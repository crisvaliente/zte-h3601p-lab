"""Offline public CLI tests: synthetic data only, copied tool, no capture backend."""
import copy
import hashlib
import json
import os
from pathlib import Path
import shutil
import stat
import struct
import subprocess
import sys
import tempfile
import unittest

TOOL = Path(__file__).resolve().parents[2] / 'tools/zte_analyze.py'
TOKENS = ('session_mgr.lua', 'OssHadbgScanTimer', 'OssHadbgScanWork', 'jiffies',
          'Non1905Neighbor', 'OssEventListCallChain', 'wlan5g0', 'AssocRate=', 'RSSI', 'SNR', 'CSI')


def frame(payload=b'', source=b'\xc0\x00\x02\x01', dest=b'\xc0\x00\x02\x02', port=514,
          protocol=17, fragment=0, vlan=False):
    udp = struct.pack('!HHHH', 999, port, 8 + len(payload), 0) + payload
    ip = struct.pack('!BBHHHBBH4s4s', 0x45, 0, 20 + len(udp), 0, fragment,
                     64, protocol, 0, source, dest) + udp
    return b'\x00' * 12 + (b'\x81\x00\x00\x01\x08\x00' if vlan else b'\x08\x00') + ip


def pcap(records=(), endian='<', nano=False, **header):
    result = struct.pack(endian + 'IHHIIII', 0xa1b23c4d if nano else 0xa1b2c3d4,
                         header.get('major', 2), 4, 0, 0, header.get('snaplen', 65535), header.get('link', 1))
    for sec, fraction, packet, original in records:
        result += struct.pack(endian + 'IIII', sec, fraction, len(packet), original or len(packet)) + packet
    return result


class AnalyzeCLI(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'tools').mkdir()
        if TOOL.exists():
            shutil.copyfile(TOOL, self.root / 'tools/zte_analyze.py')
        (self.root / 'capturas').mkdir(mode=0o700)
        self.session = self.root / 'capturas/session'
        self.session.mkdir(mode=0o700)
        self.manifest = dict(schema='zte-lab-capture/v1', state='complete',
                             started_utc='2026-01-01T00:00:00Z', ended_utc='2026-01-01T00:00:01Z',
                             started_monotonic_ns=1000000000, ended_monotonic_ns=2000000000,
                             interface='eth-test', source='192.0.2.2', host='192.0.2.1', port=514,
                             duration=1, max_packets=2000, snaplen=65535,
                             tool={'name': 'zte_capture', 'version': '1.0'},
                             backend={'name': 'tcpdump', 'version': 'synthetic', 'returncode': 0},
                             command=['private'], counters=dict(captured=0, received_by_filter=None, dropped_by_kernel=2))
        self.fixture()

    def put(self, name, data):
        path = self.session / name
        path.write_bytes(data)
        path.chmod(0o600)

    def metadata(self):
        self.put('manifest.json', json.dumps(self.manifest).encode())

    def fixture(self, raw=None):
        raw = pcap() if raw is None else raw
        self.put('capture.pcap', raw)
        self.manifest['capture'] = dict(file='capture.pcap', bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest())
        self.metadata()

    def snapshot(self):
        return {str(p.relative_to(self.root)): (p.lstat().st_mode,
                os.readlink(p) if p.is_symlink() else (p.read_bytes() if p.is_file() else None))
                for p in self.root.rglob('*')}

    def cli(self, *args):
        result = subprocess.run([sys.executable, str(self.root / 'tools/zte_analyze.py'), *args],
                                cwd=self.root, capture_output=True, text=True, timeout=3)
        self.assertNotIn('Traceback', result.stderr)
        self.assertNotIn('SECRET', result.stdout + result.stderr)
        return result

    def analyze(self):
        before = self.snapshot()
        r = self.cli('analyze', '--session', 'capturas/session')
        self.assertEqual(self.snapshot(), before)
        self.assertEqual((r.returncode, r.stderr), (0, ''))
        data = json.loads(r.stdout)
        self.assertEqual(r.stdout, json.dumps(data, sort_keys=True) + '\n')
        return data

    def reject(self, *args, arguments=False):
        before = self.snapshot()
        r = self.cli(*(args or ('analyze', '--session', 'capturas/session')))
        self.assertEqual((r.returncode, r.stdout, r.stderr),
                         (1, '', 'invalid arguments; use --help\n' if arguments else 'invalid session or artifact\n'))
        self.assertEqual(self.snapshot(), before)

    def test_help_and_arguments(self):
        for args in [('--help',), ('analyze', '--help'), ('mark', '--help')]:
            before = self.snapshot()
            r = self.cli(*args)
            self.assertEqual((r.returncode, r.stderr), (0, ''))
            self.assertIn('usage:', r.stdout)
            self.assertEqual(self.snapshot(), before)
        self.reject(arguments=True, *('analyze',))
        r = self.cli()
        self.assertEqual((r.returncode, r.stdout, r.stderr), (1, '', 'invalid arguments; use --help\n'))
        for args in [('SECRET',), ('analyze', '--sess', 'capturas/session'),
                     ('mark', '--session', 'capturas/session', '--phase', 'SECRET'),
                     ('analyze', '--session', 'capturas/session', '--SECRET')]:
            self.reject(*args, arguments=True)
        for path in ['../SECRET', '/SECRET', 'capturas/..', 'capturas/a/b', 'capturas/SECRET\n', 'capturas/' + 'a'*81]:
            self.reject('analyze', '--session', path, arguments=True)

    def test_empty_t1_manifest(self):
        data = self.analyze()
        self.assertEqual(set(data), {'schema', 'total_records', 'selected_udp', 'skips', 'tokens',
                                     'intervals', 'kernel_counters', 'kernel_counter_evidence', 'markers'})
        self.assertEqual(data['schema'], 'zte-lab-analysis/v1')
        self.assertEqual(data['total_records'], 0)
        self.assertEqual(data['selected_udp'], 0)
        self.assertEqual(data['tokens'], dict.fromkeys(TOKENS, 0))
        self.assertEqual(data['kernel_counters'], self.manifest['counters'])
        self.assertEqual(data['kernel_counter_evidence'], 'manifest-reported; not independently verified')
        self.assertEqual(data['markers'], [])
        self.assertEqual(data['intervals']['OssHadbgScanTimer'], dict(count=0, min=None, max=None, median=None, backward_timestamps=0))

    def test_filtered_tokens_intervals_all_encodings(self):
        payload = ('SECRET serial SSID 192.0.2.1 ' + ' '.join(TOKENS) + ' OssHadbgScanTimer').encode()
        for endian in '<>':
            for nano in [False, True]:
                scale = 1000000000 if nano else 1000000
                records = [(1, scale-1, frame(payload), 0), (2, 0, frame(payload, vlan=True), 0),
                           (1, 0, frame(payload), 0), (4, 0, frame(payload), 0),
                           (4, 0, frame(payload, port=515), 0),
                           (4, 0, frame(payload, source=b'\xc0\x00\x02\x03'), 0),
                           (4, 0, frame(payload, dest=b'\xc0\x00\x02\x03'), 0)]
                self.fixture(pcap(records, endian, nano))
                data = self.analyze()
                self.assertEqual((data['total_records'], data['selected_udp']), (7, 4))
                self.assertEqual(data['tokens'], dict.fromkeys(TOKENS, 4))
                self.assertEqual(data['skips']['filtered'], 3)
                self.assertEqual(data['intervals']['OssHadbgScanTimer'],
                                 dict(count=2, min=1/scale, max=2.0, median=(2+1/scale)/2, backward_timestamps=1))

    def test_fractional_utc_and_record_boundary(self):
        self.manifest.update(started_utc='2026-01-01T00:00:00Z', ended_utc='2026-01-01T00:00:00.100000Z')
        self.fixture(pcap([(1, 0, frame(b'CSI'), 0)]*2000))
        data = self.analyze()
        self.assertEqual((data['total_records'], data['selected_udp'], data['tokens']['CSI']), (2000, 2000, 2000))

    def test_udp_boundaries_and_timestamp_statistics(self):
        # Ethernet padding is outside IP/UDP lengths; do not tokenize it.
        records = [(t, 0, frame(b'OssHadbgScanWork') + b'CSI SECRET', 0) for t in (1, 1, 3, 7)]
        self.fixture(pcap(records))
        data = self.analyze()
        self.assertEqual(data['tokens']['CSI'], 0)
        self.assertEqual(data['intervals']['OssHadbgScanWork'], dict(count=3, min=0.0, max=4.0, median=2.0, backward_timestamps=0))
        for edit in [(14, b'\x44'), (38, b'\x00\x07'), (16, b'\xff\xff')]:
            packet = bytearray(frame())
            offset, value = edit
            packet[offset:offset+len(value)] = value
            self.fixture(pcap([(0, 0, packet, 0)]))
            self.assertEqual(self.analyze()['skips']['truncated'], 1)

    def test_packet_skips_lengths(self):
        udp_bad = bytearray(frame(b'x')); udp_bad[38:40] = b'\x00\x40'
        ip_bad = bytearray(frame()); ip_bad[16:18] = b'\x00\x13'
        packets = [b'\x00', b'\x00'*12+b'\x86\xdd', frame(protocol=6), frame(fragment=0x2000),
                   bytes(udp_bad), bytes(ip_bad), frame()[:30]]
        self.fixture(pcap([(1, 0, p, 0) for p in packets] + [(1, 0, frame(), 100)]))
        d = self.analyze()
        self.assertEqual(d['skips'], dict(unsupported=1, non_udp=1, fragmented=1, truncated=5, filtered=0))
        self.assertEqual(d['selected_udp'], 0)

    def test_malformed_pcaps(self):
        raw = pcap([(1, 0, frame(), 0)])
        bad = [b'', b'SECRET', pcap(major=3), pcap(snaplen=64), pcap(link=101),
               pcap()+b'x', raw[:-1], pcap()+struct.pack('<IIII', 1, 0, 65536, 65536),
               pcap()+struct.pack('<IIII', 1, 1000000, 0, 0),
               pcap()+struct.pack('<IIII', 1, 0, 2, 1)+b'xx',
               pcap([(1, 0, b'', 0)]*2001)]
        for data in bad:
            with self.subTest(length=len(data)):
                self.fixture(data)
                self.reject()

    def test_invalid_manifest(self):
        original = copy.deepcopy(self.manifest)
        for key, value in [('schema', 'SECRET'), ('state', 'failed'), ('ended_utc', None),
                           ('ended_monotonic_ns', None), ('ended_monotonic_ns', 0),
                           ('source', 'SECRET'), ('host', '::1'), ('source', 123),
                           ('port', True), ('port', 0), ('port', 65536), ('snaplen', 64),
                           ('max_packets', 2001), ('duration', False),
                           ('counters', {'captured': 'SECRET'}), ('counters', dict(original['counters'], captured=-1)),
                           ('capture', dict(original['capture'], file='../SECRET')),
                           ('capture', dict(original['capture'], bytes=True)),
                           ('capture', dict(original['capture'], bytes=25)),
                           ('capture', dict(original['capture'], bytes=2000*(65535+16)+25)),
                           ('counters', dict(original['counters'], captured=True)),
                           ('host', '224.0.0.1'), ('source', '0.0.0.0'),
                           ('started_monotonic_ns', True), ('ended_utc', 'SECRET'),
                           ('capture', dict(original['capture'], sha256='0'*64))]:
            self.manifest = dict(original, **{key: value})
            self.metadata()
            self.reject()
        self.put('manifest.json', b'{SECRET')
        self.reject()

    def test_private_paths_and_files(self):
        for path in [self.root/'capturas', self.session, self.session/'manifest.json', self.session/'capture.pcap']:
            mode = stat.S_IMODE(path.stat().st_mode)
            path.chmod(0o755 if path.is_dir() else 0o644)
            self.reject()
            path.chmod(mode)
        for path in [self.session/'manifest.json', self.session/'capture.pcap', self.session, self.root/'capturas']:
            target = path.with_name(path.name + '-original')
            path.rename(target)
            path.symlink_to(target, target_is_directory=target.is_dir())
            self.reject()
            path.rename(self.root / ('saved-link-' + path.name))
            target.rename(path)

    def test_mark_active_and_finalized(self):
        for state in ['complete', 'failed']:
            if state == 'failed':
                self.manifest.update(state=state, ended_utc=None, ended_monotonic_ns=None, capture=None)
                self.metadata()
            for phase in ['baseline', 'disconnected', 'reconnected', 'recovery']:
                before = self.snapshot()
                r = self.cli('mark', '--session', 'capturas/session', '--phase', phase)
                self.assertEqual((r.returncode, r.stdout, r.stderr), (0, '{"state": "marked"}\n', ''))
                after = self.snapshot()
                added = set(after) - set(before)
                self.assertEqual(len(added), 1)
                for key in before:
                    self.assertEqual(after[key], before[key])
                marker = self.root / added.pop()
                self.assertRegex(marker.name, r'^marker-[0-9a-f]{32}\.json$')
                self.assertEqual(stat.S_IMODE(marker.stat().st_mode), 0o600)
                m = json.loads(marker.read_text())
                self.assertEqual(set(m), {'schema', 'phase', 'utc', 'monotonic_ns'})
                self.assertEqual(m['schema'], 'zte-lab-marker/v1')
                self.assertEqual(m['phase'], phase)
                self.assertTrue(m['utc'].endswith('Z'))
        self.reject()  # Active sessions cannot be analyzed.

    def test_marker_offsets_and_rejections(self):
        marker = dict(schema='zte-lab-marker/v1', phase='baseline', utc='2026-01-01T00:00:00Z', monotonic_ns=1250000000)
        self.put('marker-'+'a'*32+'.json', json.dumps(marker).encode())
        self.assertEqual(self.analyze()['markers'], [dict(phase='baseline', offset_seconds=0.25)])
        for change in [dict(phase='SECRET'), dict(schema='SECRET'), dict(monotonic_ns=True), dict(extra='SECRET'), dict(utc='SECRET')]:
            self.put('marker-'+'a'*32+'.json', json.dumps(dict(marker, **change)).encode())
            self.reject()
        self.put('marker-'+'a'*32+'.json', json.dumps(marker).encode())
        p = self.session / ('marker-'+'a'*32+'.json')
        p.chmod(0o644)
        self.reject()
        p.chmod(0o600)
        (self.session/'marker-bad.json').symlink_to(p)
        self.reject()

    def test_mark_rejects_nonactive_failure_and_bad_session(self):
        original = copy.deepcopy(self.manifest)
        for change in [dict(state='failed'), dict(state='complete', ended_utc=None),
                       dict(state='failed', ended_utc=None, ended_monotonic_ns=None),
                       dict(source='SECRET')]:
            self.manifest = dict(original, **change)
            self.metadata()
            self.reject('mark', '--session', 'capturas/session', '--phase', 'baseline')
        self.manifest = original
        self.metadata()
        self.session.chmod(0o755)
        self.reject('mark', '--session', 'capturas/session', '--phase', 'baseline')

    def test_marker_limit_and_invalid_mark_no_effects(self):
        marker = json.dumps(dict(schema='zte-lab-marker/v1', phase='recovery', utc='2026-01-01T00:00:00Z', monotonic_ns=0)).encode()
        for i in range(1000):
            self.put(f'marker-{i:032x}.json', marker)
        self.assertEqual(len(self.analyze()['markers']), 1000)
        self.reject('mark', '--session', 'capturas/session', '--phase', 'baseline')
        self.put(f'marker-{1000:032x}.json', marker)
        self.reject()
        self.reject('mark', '--session', 'capturas/session', '--phase', 'baseline')


if __name__ == '__main__':
    unittest.main()
