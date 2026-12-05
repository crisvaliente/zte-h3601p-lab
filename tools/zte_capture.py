#!/usr/bin/env python3
"""Bounded, passive Linux acquisition. Raw diagnostics never reach the terminal."""
import argparse
from datetime import datetime, timezone
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import shutil
import stat
import struct
import subprocess
import sys
import time

VERSION = '1.0'
ROOT = Path(__file__).resolve().parent.parent
ENV = dict(os.environ, LC_ALL='C')


class CaptureError(Exception):
    """Only fixed, non-sensitive messages may cross the CLI boundary."""


class Parser(argparse.ArgumentParser):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, allow_abbrev=False, **kwargs)

    def error(self, message):
        raise CaptureError('invalid arguments; use --help')


def ipv4(value):
    try:
        address = ipaddress.IPv4Address(value)
    except ipaddress.AddressValueError:
        raise argparse.ArgumentTypeError('invalid IPv4') from None
    if address.is_unspecified or address.is_multicast or int(address) == 0xffffffff:
        raise argparse.ArgumentTypeError('unicast IPv4 required')
    return str(address)


def bounded(low, high):
    def parse(value):
        if not re.fullmatch(r'[0-9]+', value) or not low <= int(value) <= high:
            raise argparse.ArgumentTypeError('out of range')
        return int(value)
    return parse


def interface(value):
    if not re.fullmatch(r'[A-Za-z0-9_][A-Za-z0-9_.:-]{0,14}', value):
        raise argparse.ArgumentTypeError('invalid interface')
    return value


def output(value):
    if not re.fullmatch(r'capturas/[A-Za-z0-9][A-Za-z0-9_.-]{0,79}', value):
        raise argparse.ArgumentTypeError('output must be capturas/session')
    return value.split('/')[1]


def arguments():
    parser = Parser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    for action in ('preflight', 'capture'):
        command = commands.add_parser(action, help=action)
        command.add_argument('--interface', type=interface, required=True)
        command.add_argument('--source', type=ipv4, required=True, help='local IPv4')
        command.add_argument('--host', type=ipv4, required=True, help='remote sender IPv4')
        if action == 'capture':
            command.add_argument('--output', type=output, required=True,
                                 help='exclusive capturas/session under the repository')
            command.add_argument('--duration', type=bounded(1, 300), required=True,
                                 help='integer seconds, 1..300')
            command.add_argument('--max-packets', type=bounded(1, 2000), required=True)
            command.add_argument('--port', type=bounded(1, 65535), default=514)
            command.add_argument('--sudo', action='store_true', help='explicit noninteractive backend elevation only')
    return parser.parse_args()


def executable(name):
    path = shutil.which(name)
    if not path:
        raise CaptureError('required backend unavailable')
    return path


def ip_json(*args):
    try:
        result = subprocess.run([executable('ip'), '-j', *args], capture_output=True,
                                timeout=5, env=ENV, check=False)
        if result.returncode:
            raise CaptureError('preflight failed')
        data = json.loads(result.stdout)
        if not isinstance(data, list) or not data or not isinstance(data[0], dict):
            raise CaptureError('preflight failed')
        return data
    except (ValueError, OSError, subprocess.TimeoutExpired):
        raise CaptureError('preflight failed') from None


def preflight(args):
    link = ip_json('link', 'show', 'dev', args.interface)[0]
    if ('UP' not in link.get('flags', []) or 'LOWER_UP' not in link.get('flags', [])
            or link.get('carrier', 1) != 1 or link.get('operstate') != 'UP'):
        raise CaptureError('preflight failed')
    addresses = ip_json('addr', 'show', 'dev', args.interface)
    try:
        assigned = any(a.get('family') == 'inet' and a.get('local') == args.source
                       for entry in addresses for a in entry.get('addr_info', []))
    except (AttributeError, TypeError):
        raise CaptureError('preflight failed') from None
    if not assigned:
        raise CaptureError('preflight failed')
    route = ip_json('route', 'get', args.host, 'from', args.source, 'oif', args.interface)[0]
    # iproute2 may report the explicit selector as "from", not "prefsrc".
    selected = [route[key] for key in ('from', 'prefsrc', 'src') if key in route]
    if (route.get('dev') != args.interface or not selected
            or any(source != args.source for source in selected)
            or route.get('type', 'unicast') != 'unicast'):
        raise CaptureError('preflight failed')


def check_output(session):
    """Read-only early validation, repeated with no-follow dirfds at creation."""
    parent = ROOT / 'capturas'
    if os.path.lexists(parent):
        info = parent.lstat()
        if not stat.S_ISDIR(info.st_mode) or stat.S_IMODE(info.st_mode) != 0o700:
            raise CaptureError('output parent must be a private directory')
    if os.path.lexists(parent / session):
        raise CaptureError('output already exists')


def session_fd(session):
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    with_dir = os.open(ROOT, flags)
    try:
        try:
            os.mkdir('capturas', 0o700, dir_fd=with_dir)
        except FileExistsError:
            pass
        parent = os.open('capturas', flags, dir_fd=with_dir)
        try:
            if stat.S_IMODE(os.fstat(parent).st_mode) != 0o700:
                raise CaptureError('output parent must be a private directory')
            os.mkdir(session, 0o700, dir_fd=parent)
            return os.open(session, flags, dir_fd=parent)
        finally:
            os.close(parent)
    finally:
        os.close(with_dir)


def private_file(directory, name):
    descriptor = os.open(name, os.O_RDWR | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW,
                         0o600, dir_fd=directory)
    return os.fdopen(descriptor, 'w+b')


def utc():
    return datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')


def write_manifest(handle, manifest):
    handle.seek(0)
    handle.write((json.dumps(manifest, indent=2, sort_keys=True) + '\n').encode('utf-8'))
    handle.truncate()
    handle.flush()
    os.fsync(handle.fileno())


def pcap_header(header):
    endian = {b'\xd4\xc3\xb2\xa1': '<', b'\xa1\xb2\xc3\xd4': '>',
              b'\x4d\x3c\xb2\xa1': '<', b'\xa1\xb2\x3c\x4d': '>'}.get(header[:4])
    if len(header) != 24 or not endian:
        return False
    _, major, minor, _, _, snaplen, _ = struct.unpack(endian + 'IHHIIII', header)
    return (major, minor, snaplen) == (2, 4, 65535)


def counters(stderr):
    result = {}
    for key, label in [('captured', 'packets? captured'),
                       ('received_by_filter', 'packets? received by filter'),
                       ('dropped_by_kernel', 'packets? dropped by kernel')]:
        matches = re.findall(r'^([0-9]+) ' + label + r'\s*$', stderr, re.MULTILINE)
        result[key] = int(matches[0]) if len(matches) == 1 else None
    return result


def capture(args):
    check_output(args.output)
    preflight(args)
    tcpdump = executable('tcpdump')
    if args.sudo:
        command = [executable('sudo'), '-n', '--', '/usr/bin/timeout', '-k', '2s',
                   f'{args.duration}s', '/usr/bin/tcpdump']
    else:
        command = [executable('timeout'), '-k', '2s', f'{args.duration}s', tcpdump]
    command += ['-p', '-nn', '-i', args.interface, '-s', '65535', '-U', '-c',
                str(args.max_packets), '-w', '-',
                f'udp and src host {args.host} and dst host {args.source} and dst port {args.port}']
    try:
        version = subprocess.run([tcpdump, '--version'], capture_output=True,
                                 timeout=5, env=ENV, check=False)
        backend_version = version.stdout.decode('utf-8', 'replace').splitlines()[0] if version.returncode == 0 and version.stdout else None
    except (OSError, subprocess.TimeoutExpired):
        backend_version = None
    manifest = {
        'schema': 'zte-lab-capture/v1', 'state': 'failed',
        'started_utc': utc(), 'started_monotonic_ns': time.monotonic_ns(),
        'ended_utc': None, 'ended_monotonic_ns': None,
        'interface': args.interface, 'source': args.source, 'host': args.host,
        'port': args.port, 'duration': args.duration, 'max_packets': args.max_packets,
        'snaplen': 65535, 'tool': {'name': 'zte_capture', 'version': VERSION},
        'backend': {'name': 'tcpdump', 'version': backend_version, 'returncode': None},
        'command': command, 'capture': None,
        'counters': dict.fromkeys(('captured', 'received_by_filter', 'dropped_by_kernel')),
    }
    directory = session_fd(args.output)
    try:
        with private_file(directory, 'manifest.json') as metadata:
            write_manifest(metadata, manifest)
            with private_file(directory, 'capture.pcap.part') as pcap, private_file(directory, 'tcpdump.stderr') as diagnostics:
                try:
                    result = subprocess.run(command, stdout=pcap, stderr=diagnostics,
                                            timeout=args.duration + 5, env=ENV, check=False)
                    manifest['backend']['returncode'] = result.returncode
                except (OSError, subprocess.TimeoutExpired):
                    pass  # Private failed artifact; never disclose backend text.
                pcap.flush()
                os.fsync(pcap.fileno())
                pcap.seek(0)
                valid_header = pcap_header(pcap.read(24))
                pcap.seek(0)
                digest = hashlib.file_digest(pcap, 'sha256').hexdigest()
                manifest['capture'] = {'file': 'capture.pcap', 'bytes': os.fstat(pcap.fileno()).st_size,
                                       'sha256': digest}
                diagnostics.seek(0)
                stderr = diagnostics.read().decode('utf-8', 'replace')
                manifest['counters'] = counters(stderr)
                code = manifest['backend']['returncode']
                bounded_end = (code == 124 and 'listening on ' in stderr
                               and all(v is not None for v in manifest['counters'].values()))
                if valid_header and (code == 0 or bounded_end):
                    manifest['state'] = 'complete'
            # Never expose a final PCAP name while a backend is still running.
            os.rename('capture.pcap.part', 'capture.pcap', src_dir_fd=directory, dst_dir_fd=directory)
            manifest['ended_utc'] = utc()
            manifest['ended_monotonic_ns'] = time.monotonic_ns()
            write_manifest(metadata, manifest)
    finally:
        os.close(directory)
    if manifest['state'] != 'complete':
        raise CaptureError('capture failed; private diagnostic retained')


def main():
    try:
        args = arguments()
        if args.action == 'preflight':
            preflight(args)
            print(json.dumps({'state': 'ready'}))
        else:
            capture(args)
            print(json.dumps({'state': 'complete'}))
        return 0
    except CaptureError as error:
        print(str(error), file=sys.stderr)
        return 1
    except (OSError, ValueError, TypeError, KeyError):
        print('operation failed; no backend diagnostic disclosed', file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
