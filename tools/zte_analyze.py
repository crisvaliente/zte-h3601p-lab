#!/usr/bin/env python3
"""Private offline PCAP aggregates and enumerated local event markers."""
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import stat
import statistics
import struct
import sys
import time
import uuid

ROOT = Path(__file__).resolve().parent.parent
MAX_BYTES = 2000 * (65535 + 16) + 24
PHASES = ('baseline', 'disconnected', 'reconnected', 'recovery')
TOKENS = ('session_mgr.lua', 'OssHadbgScanTimer', 'OssHadbgScanWork', 'jiffies',
          'Non1905Neighbor', 'OssEventListCallChain', 'wlan5g0', 'AssocRate=', 'RSSI', 'SNR', 'CSI')
COUNTERS = ('captured', 'received_by_filter', 'dropped_by_kernel')


class Invalid(Exception):
    pass


def require(condition):
    if not condition:
        raise Invalid()


class Parser(argparse.ArgumentParser):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, allow_abbrev=False, **kwargs)

    def error(self, message):
        raise Invalid('arguments')


def session_name(value):
    if not re.fullmatch(r'capturas/[A-Za-z0-9][A-Za-z0-9_.-]{0,79}', value):
        raise argparse.ArgumentTypeError('invalid session')
    return value.split('/')[1]


def arguments():
    parser = Parser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    for action, help_text in [('analyze', 'aggregate a finalized complete session; never emit raw data'),
                              ('mark', 'create one private event marker, including during capture')]:
        command = commands.add_parser(action, help=help_text, description=help_text)
        command.add_argument('--session', type=session_name, required=True, help='capturas/session under repository root')
        if action == 'mark':
            command.add_argument('--phase', choices=PHASES, required=True)
    return parser.parse_args()


@contextmanager
def directory(name, parent=None, private=True):
    fd = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
    try:
        if private:
            require(stat.S_IMODE(os.fstat(fd).st_mode) == 0o700)
        yield fd
    finally:
        os.close(fd)


@contextmanager
def private_read(directory_fd, name, limit):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory_fd)
    try:
        info = os.fstat(fd)
        require(stat.S_ISREG(info.st_mode) and stat.S_IMODE(info.st_mode) == 0o600
                and info.st_nlink == 1 and info.st_size <= limit)
        handle = os.fdopen(fd, 'rb')
    except BaseException:
        os.close(fd)
        raise
    with handle:
        yield handle


def read_json(directory_fd, name, limit):
    with private_read(directory_fd, name, limit) as handle:
        data = handle.read(limit + 1)
    require(len(data) <= limit)
    result = json.loads(data)
    require(type(result) is dict)
    return result


def integer(value, low=0, high=2**63-1):
    return type(value) is int and low <= value <= high


def utc_valid(value):
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z', value):
        return False
    datetime.fromisoformat(value.replace('Z', '+00:00'))
    return True


def ipv4(value):
    require(type(value) is str)
    address = ipaddress.IPv4Address(value)
    require(not (address.is_unspecified or address.is_multicast or int(address) == 0xffffffff))
    return address.packed


def manifest(directory_fd, active=False):
    m = read_json(directory_fd, 'manifest.json', 65536)
    require(m['schema'] == 'zte-lab-capture/v1' and utc_valid(m['started_utc'])
            and integer(m['started_monotonic_ns']))
    ipv4(m['source'])
    ipv4(m['host'])
    require(integer(m['port'], 1, 65535) and integer(m['duration'], 1, 300)
            and integer(m['max_packets'], 1, 2000) and type(m['snaplen']) is int and m['snaplen'] == 65535)
    require(type(m['counters']) is dict and set(m['counters']) == set(COUNTERS)
            and all(v is None or integer(v) for v in m['counters'].values()))
    if active and m['state'] == 'failed' and m['ended_utc'] is None and m['ended_monotonic_ns'] is None:
        require(m['capture'] is None)
        return m
    require(m['state'] == 'complete' and utc_valid(m['ended_utc'])
            and integer(m['ended_monotonic_ns'], m['started_monotonic_ns'])
            and datetime.fromisoformat(m['ended_utc'].replace('Z', '+00:00'))
            >= datetime.fromisoformat(m['started_utc'].replace('Z', '+00:00')))
    c = m['capture']
    require(type(c) is dict and c['file'] == 'capture.pcap'
            and integer(c['bytes'], 24, MAX_BYTES) and type(c['sha256']) is str
            and re.fullmatch('[0-9a-f]{64}', c['sha256']))
    return m


def markers(directory_fd, start):
    result = []
    # scandir is incremental: even hostile directory sizes do not allocate a list.
    with os.scandir(directory_fd) as entries:
        for entry in entries:
            if not entry.name.startswith('marker-'):
                continue
            require(len(result) < 1000 and re.fullmatch(r'marker-[0-9a-f]{32}\.json', entry.name))
            m = read_json(directory_fd, entry.name, 1024)
            require(set(m) == {'schema', 'phase', 'utc', 'monotonic_ns'}
                    and m['schema'] == 'zte-lab-marker/v1' and m['phase'] in PHASES
                    and utc_valid(m['utc']) and integer(m['monotonic_ns']))
            result.append({'phase': m['phase'], 'offset_seconds': (m['monotonic_ns'] - start) / 1e9})
    return sorted(result, key=lambda m: (m['offset_seconds'], m['phase']))


def udp_payload(packet, original, source, dest, port):
    """Return one skip reason or a bounded, selected UDP payload."""
    if len(packet) < original or len(packet) < 14:
        return 'truncated', None
    kind = packet[12:14]
    offset = 14
    if kind in (b'\x81\x00', b'\x88\xa8'):
        if len(packet) < 18:
            return 'truncated', None
        kind, offset = packet[16:18], 18
    if kind != b'\x08\x00':
        return 'unsupported', None
    ip = packet[offset:]
    if len(ip) < 20 or ip[0] >> 4 != 4:
        return 'truncated', None
    ihl = (ip[0] & 15) * 4
    size = int.from_bytes(ip[2:4], 'big')
    if ihl < 20 or size < ihl or len(ip) < size:
        return 'truncated', None
    if int.from_bytes(ip[6:8], 'big') & 0x3fff:
        return 'fragmented', None
    if ip[9] != 17:
        return 'non_udp', None
    udp = ip[ihl:size]
    if len(udp) < 8:
        return 'truncated', None
    length = int.from_bytes(udp[4:6], 'big')
    if length < 8 or length != len(udp):
        return 'truncated', None
    if ip[12:16] != source or ip[16:20] != dest or int.from_bytes(udp[2:4], 'big') != port:
        return 'filtered', None
    return None, udp[8:length]


def analyze(directory_fd, m):
    summary = dict(schema='zte-lab-analysis/v1', total_records=0, selected_udp=0,
                   skips=dict.fromkeys(('unsupported', 'non_udp', 'fragmented', 'truncated', 'filtered'), 0),
                   tokens=dict.fromkeys(TOKENS, 0), intervals={}, kernel_counters=m['counters'],
                   kernel_counter_evidence='manifest-reported; not independently verified',
                   markers=markers(directory_fd, m['started_monotonic_ns']))
    times = {token: [] for token in TOKENS[1:3]}
    backward = dict.fromkeys(times, 0)
    previous = {}
    with private_read(directory_fd, 'capture.pcap', MAX_BYTES) as handle:
        require(os.fstat(handle.fileno()).st_size == m['capture']['bytes'])
        digest = hashlib.sha256()
        remaining = m['capture']['bytes']
        while remaining:
            chunk = handle.read(min(65536, remaining))
            require(chunk)
            digest.update(chunk)
            remaining -= len(chunk)
        require(not handle.read(1) and digest.hexdigest() == m['capture']['sha256'])
        handle.seek(0)
        header = handle.read(24)
        encodings = {b'\xd4\xc3\xb2\xa1': ('<', 1000000), b'\xa1\xb2\xc3\xd4': ('>', 1000000),
                     b'\x4d\x3c\xb2\xa1': ('<', 1000000000), b'\xa1\xb2\x3c\x4d': ('>', 1000000000)}
        require(len(header) == 24 and header[:4] in encodings)
        endian, scale = encodings[header[:4]]
        _, major, minor, _, _, snap, link = struct.unpack(endian + 'IHHIIII', header)
        require((major, minor, snap, link) == (2, 4, 65535, 1))
        source, dest = ipv4(m['host']), ipv4(m['source'])
        for index in range(2001):
            record = handle.read(16)
            if not record:
                break
            require(index < 2000 and len(record) == 16)
            sec, fraction, included, original = struct.unpack(endian + 'IIII', record)
            require(fraction < scale and included <= 65535 and included <= original)
            packet = handle.read(included)
            require(len(packet) == included)
            summary['total_records'] += 1
            reason, payload = udp_payload(packet, original, source, dest, m['port'])
            if reason:
                summary['skips'][reason] += 1
                continue
            summary['selected_udp'] += 1
            timestamp = sec * 1000000000 + fraction * (1000000000 // scale)
            for token in TOKENS:
                if token.encode('ascii') not in payload:
                    continue
                summary['tokens'][token] += 1
                if token in times:
                    if token in previous:
                        if timestamp < previous[token]:
                            backward[token] += 1
                            continue  # Keep the last accepted time, not the backward value.
                        times[token].append(timestamp - previous[token])
                    previous[token] = timestamp
    for token, intervals in times.items():
        summary['intervals'][token] = dict(count=len(intervals), backward_timestamps=backward[token],
                                          min=min(intervals)/1e9 if intervals else None,
                                          max=max(intervals)/1e9 if intervals else None,
                                          median=statistics.median(intervals)/1e9 if intervals else None)
    return summary


def mark(directory_fd, m, phase):
    existing = markers(directory_fd, m['started_monotonic_ns'])
    require(len(existing) < 1000)
    marker = dict(schema='zte-lab-marker/v1', phase=phase,
                  utc=datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
                  monotonic_ns=time.monotonic_ns())
    data = (json.dumps(marker, sort_keys=True) + '\n').encode('ascii')
    name = 'marker-' + uuid.uuid4().hex + '.json'
    fd = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=directory_fd)
    with os.fdopen(fd, 'wb') as handle:
        handle.write(data)
        handle.flush()
        os.fsync(handle.fileno())
    return {'state': 'marked'}


def main():
    try:
        args = arguments()
        with directory(ROOT, private=False) as root, directory('capturas', root) as parent, directory(args.session, parent) as session:
            m = manifest(session, active=args.action == 'mark')
            result = analyze(session, m) if args.action == 'analyze' else mark(session, m, args.phase)
        print(json.dumps(result, sort_keys=True))
        return 0
    except Invalid as error:
        print('invalid arguments; use --help' if error.args else 'invalid session or artifact', file=sys.stderr)
    except (OSError, ValueError, TypeError, KeyError, OverflowError, RecursionError):
        print('invalid session or artifact', file=sys.stderr)
    return 1


if __name__ == '__main__':
    sys.exit(main())
