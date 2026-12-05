"""Public CLI contract; all network/privilege backends are synthetic."""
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


TOOL = Path(__file__).resolve().parents[2] / "tools" / "zte_capture.py"
PCAP = struct.pack("<IHHIIII", 0xA1B2C3D4, 2, 4, 0, 0, 65535, 1)
FAKE = r'''#!/usr/bin/env python3
import json, os, pathlib, struct, sys
name = pathlib.Path(sys.argv[0]).name
args = sys.argv[1:]
with open(os.environ['CALLS'], 'a') as f:
    f.write(json.dumps([name] + args) + '\n')
mode = os.environ.get('MODE', '')
if name == 'ip':
    if mode == 'malformed': print('{bad json'); sys.exit(0)
    if mode == 'badshape': print('[{"addr_info": [null]}]'); sys.exit(0)
    if mode == 'ipfail':
        print('SECRET backend diagnostic', file=sys.stderr); sys.exit(1)
    if 'link' in args:
        result = [{'flags': ['UP', 'LOWER_UP'], 'operstate': 'UP', 'carrier': 1}]
        if mode == 'down': result[0]['flags'] = []
        if mode == 'nocarrier': result[0]['carrier'] = 0
    elif 'addr' in args:
        result = [{'addr_info': [{'family': 'inet', 'local': '192.0.2.2'}]}]
        if mode == 'noaddress': result[0]['addr_info'] = []
        if mode == 'badaddr': result[0]['addr_info'] = [None]
    else:
        result = [{'dev': 'eth-test', 'prefsrc': '192.0.2.2'}]
        if mode == 'wrongroute': result[0]['dev'] = 'wifi-test'
        if mode == 'wrongsource': result[0]['prefsrc'] = '192.0.2.99'
        if mode == 'routefrom': result = [{'dev': 'eth-test', 'from': '192.0.2.2'}]
        if mode == 'nosource': result = [{'dev': 'eth-test'}]
    print(json.dumps(result)); sys.exit(0)
if name == 'sudo':
    assert args[:4] == ['-n', '--', '/usr/bin/timeout', '-k']
    assert args[6] == '/usr/bin/tcpdump'
    if mode == 'sudodeny': print('SECRET sudo denial', file=sys.stderr); sys.exit(1)
    os.execv(os.environ['FAKEBIN'] + '/timeout', ['timeout'] + args[3:])
if name == 'timeout':
    assert args[:2] == ['-k', '2s']
    assert args[2].endswith('s')
    os.execv(os.environ['FAKEBIN'] + '/tcpdump', ['tcpdump'] + args[4:])
if args == ['--version']:
    print('tcpdump version synthetic-1'); sys.exit(0)
assert '-p' in args and '-A' not in args and '-X' not in args
session = pathlib.Path('capturas') / os.environ.get('SESSION', 'session')
assert not (session / 'capture.pcap').exists()
assert (session / 'capture.pcap.part').exists()
assert os.environ['LC_ALL'] == 'C'
if mode == 'permission':
    print('SECRET permission failure', file=sys.stderr); sys.exit(1)
if mode == 'hang':
    import time
    time.sleep(20)
if mode in ('badheader', 'timeoutbadheader'):
    sys.stdout.buffer.write(b'SECRET not pcap')
else:
    sys.stdout.buffer.write(struct.pack('<IHHIIII', 0xa1b2c3d4, 2, 4, 0, 0, 65535, 1))
if mode == 'packets':
    frame = bytes.fromhex('00112233445566778899aabb0800' '4500001c0000000040110000c0000201c0000202' '0202020200080000')
    sys.stdout.buffer.write(struct.pack('<IIII', 1700000000, 0, len(frame), len(frame)) + frame)
if mode != 'nostart': print('tcpdump: listening on eth-test', file=sys.stderr)
if mode != 'nocounters':
    print('1 packet captured\n4 packets received by filter\n2 packets dropped by kernel' if mode == 'packets' else '0 packets captured\n0 packets received by filter\n0 packets dropped by kernel', file=sys.stderr)
print('SECRET diagnostic only', file=sys.stderr)
sys.exit(124 if mode in ('timeout', 'nostart', 'nocounters', 'timeoutbadheader') and not os.environ.get('NO_TIMEOUT') else (1 if mode == 'backendfail' else 0))
'''


class CaptureCLI(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'tools').mkdir()
        if TOOL.exists():
            shutil.copyfile(TOOL, self.root / 'tools/zte_capture.py')
        self.bin = self.root / 'bin'
        self.bin.mkdir()
        for name in ('ip', 'tcpdump', 'timeout', 'sudo'):
            path = self.bin / name
            path.write_text(FAKE)
            path.chmod(0o700)  # Only synthetic executables inside this isolated fixture.
        (self.bin / 'python3').symlink_to(sys.executable)
        self.calls = self.root / 'calls'
        self.env = dict(os.environ, PATH=str(self.bin) + os.pathsep + os.environ['PATH'],
                        CALLS=str(self.calls), FAKEBIN=str(self.bin))
        self.base = ['--interface', 'eth-test', '--source', '192.0.2.2', '--host', '192.0.2.1']

    def cli(self, *args, mode=''):
        session = 'session'
        # Last duplicate wins, matching argparse's documented store behavior.
        if '--output' in args:
            session = args[len(args) - 1 - args[::-1].index('--output') + 1].split('/')[-1]
        result = subprocess.run([sys.executable, str(self.root / 'tools/zte_capture.py'), *args],
                                cwd=self.root, env=dict(self.env, MODE=mode, SESSION=session),
                                capture_output=True, text=True, timeout=8)
        self.assertNotIn('SECRET', result.stdout + result.stderr)
        self.assertNotIn('Traceback', result.stderr)
        return result

    def capture(self, *extra, mode=''):
        return self.cli('capture', *self.base, '--output', 'capturas/session',
                        '--duration', '1', '--max-packets', '2', *extra, mode=mode)

    def recorded(self):
        return [json.loads(line) for line in self.calls.read_text().splitlines()] if self.calls.exists() else []

    def test_help(self):
        for args in [('--help',), ('preflight', '--help'), ('capture', '--help')]:
            result = self.cli(*args)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn('usage:', result.stdout)
        self.assertEqual(self.recorded(), [])

    def test_preflight_bound_overlap(self):
        result = self.cli('preflight', *self.base)
        self.assertEqual((result.returncode, result.stderr), (0, ''))
        self.assertEqual(json.loads(result.stdout), {'state': 'ready'})
        route = self.recorded()[-1]
        self.assertEqual(route, ['ip', '-j', 'route', 'get', '192.0.2.1', 'from', '192.0.2.2', 'oif', 'eth-test'])
        self.assertFalse((self.root / 'capturas').exists())

    def test_preflight_explicit_from_route_response(self):
        result = self.cli('preflight', *self.base, mode='routefrom')
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (0, '{"state": "ready"}\n', ''))

    def test_preflight_failures_do_not_create_output(self):
        for mode in ('down', 'nocarrier', 'noaddress', 'wrongroute', 'wrongsource', 'nosource', 'ipfail', 'malformed', 'badshape', 'badaddr'):
            with self.subTest(mode=mode):
                result = self.capture(mode=mode)
                self.assertEqual((result.returncode, result.stdout, result.stderr),
                                 (1, '', 'preflight failed\n'))
                self.assertFalse((self.root / 'capturas').exists())
        self.assertFalse(any(c[0] in ('tcpdump', 'sudo', 'timeout') for c in self.recorded()))

    def test_capture_manifest_and_private_files(self):
        result = self.capture()
        self.assertEqual((result.returncode, result.stderr), (0, ''))
        self.assertEqual(json.loads(result.stdout), {'state': 'complete'})
        session = self.root / 'capturas/session'
        manifest = json.loads((session / 'manifest.json').read_text())
        self.assertEqual(manifest['schema'], 'zte-lab-capture/v1')
        self.assertEqual(manifest['state'], 'complete')
        self.assertEqual(manifest['capture'], {'file': 'capture.pcap', 'bytes': 24, 'sha256': hashlib.sha256(PCAP).hexdigest()})
        self.assertEqual(manifest['counters'], {'captured': 0, 'received_by_filter': 0, 'dropped_by_kernel': 0})
        for key, value in dict(interface='eth-test', source='192.0.2.2', host='192.0.2.1', port=514, duration=1, max_packets=2, snaplen=65535).items():
            self.assertEqual(manifest[key], value)
        self.assertLessEqual(manifest['started_monotonic_ns'], manifest['ended_monotonic_ns'])
        for key in ('started_utc', 'ended_utc'):
            self.assertTrue(manifest[key].endswith('Z'))
        self.assertTrue(manifest['backend']['version'])
        self.assertTrue(manifest['tool']['version'])
        command = manifest['command']
        self.assertEqual(command[:4], [str(self.bin / 'timeout'), '-k', '2s', '1s'])
        self.assertEqual(command[-1], 'udp and src host 192.0.2.1 and dst host 192.0.2.2 and dst port 514')
        self.assertEqual(command[command.index('-s') + 1], '65535')
        self.assertEqual(command[command.index('-c') + 1], '2')
        self.assertEqual(command[command.index('-w') + 1], '-')
        self.assertIn('-p', command)
        self.assertNotIn('-A', command)
        self.assertNotIn('-X', command)
        self.assertEqual((session / 'capture.pcap').read_bytes(), PCAP)
        self.assertFalse((session / 'capture.pcap.part').exists())
        self.assertIn('SECRET', (session / 'tcpdump.stderr').read_text())
        for path in [self.root / 'capturas', session, *session.iterdir()]:
            self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o700 if path.is_dir() else 0o600)

    def test_timeout_is_complete_only_with_start_header_and_counters(self):
        self.assertEqual(self.capture(mode='timeout').returncode, 0)

    def test_nonempty_capture_and_upper_bounds(self):
        result = self.capture('--duration', '300', '--max-packets', '2000', '--port', '65535', mode='packets')
        self.assertEqual(result.returncode, 0, result.stderr)
        session = self.root / 'capturas/session'
        manifest = json.loads((session / 'manifest.json').read_text())
        raw = (session / 'capture.pcap').read_bytes()
        self.assertGreater(len(raw), 24)
        self.assertEqual(manifest['capture']['bytes'], len(raw))
        self.assertEqual(manifest['capture']['sha256'], hashlib.sha256(raw).hexdigest())
        self.assertEqual(manifest['counters'], {'captured': 1, 'received_by_filter': 4, 'dropped_by_kernel': 2})
        self.assertEqual(manifest['duration'], 300)
        self.assertEqual(manifest['max_packets'], 2000)
        self.assertEqual(manifest['command'][3], '300s')

    def test_success_without_counters_does_not_invent_them(self):
        # Force normal exit while suppressing counters.
        self.env['NO_TIMEOUT'] = '1'
        result = self.capture(mode='nocounters')
        self.assertEqual(result.returncode, 0, result.stderr)
        manifest = json.loads((self.root / 'capturas/session/manifest.json').read_text())
        self.assertTrue(all(value is None for value in manifest['counters'].values()))

    def test_missing_required_and_unknown_arguments(self):
        for args in [('preflight',), ('capture', *self.base),
                     ('preflight', *self.base, '--sudo'),
                     ('preflight', *self.base, '--inter', 'eth-test')]:
            result = self.cli(*args)
            self.assertEqual((result.returncode, result.stdout, result.stderr),
                             (1, '', 'invalid arguments; use --help\n'))
        self.assertEqual(self.recorded(), [])

    def test_missing_backend_does_not_create_artifacts(self):
        # A renamed executable cannot be found; no real system fallback.
        self.env['PATH'] = str(self.bin)
        (self.bin / 'tcpdump').rename(self.bin / 'unavailable')
        result = self.capture()
        self.assertEqual(result.returncode, 1)
        self.assertFalse((self.root / 'capturas').exists())
        self.assertEqual(len(self.recorded()), 3)

    def test_backend_deadline_retains_failed_artifact(self):
        result = self.capture(mode='hang')
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (1, '', 'capture failed; private diagnostic retained\n'))
        session = self.root / 'capturas/session'
        manifest = json.loads((session / 'manifest.json').read_text())
        self.assertEqual(manifest['state'], 'failed')
        self.assertIsNone(manifest['backend']['returncode'])
        self.assertTrue((session / 'capture.pcap').exists())
        self.assertFalse((session / 'capture.pcap.part').exists())

    def test_sudo_fixed_boundary(self):
        result = self.capture('--sudo', '--port', '1514')
        self.assertEqual(result.returncode, 0, result.stderr)
        command = json.loads((self.root / 'capturas/session/manifest.json').read_text())['command']
        self.assertEqual(command[:7], [str(self.bin / 'sudo'), '-n', '--', '/usr/bin/timeout', '-k', '2s', '1s'])
        self.assertEqual(command[7], '/usr/bin/tcpdump')
        self.assertNotIn(sys.executable, command)
        self.assertTrue(command[-1].endswith('dst port 1514'))

    def test_sudo_denial_is_failed_and_private(self):
        result = self.capture('--sudo', mode='sudodeny')
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (1, '', 'capture failed; private diagnostic retained\n'))
        session = self.root / 'capturas/session'
        manifest = json.loads((session / 'manifest.json').read_text())
        self.assertEqual(manifest['state'], 'failed')
        self.assertEqual(manifest['capture']['bytes'], 0)
        self.assertEqual(manifest['backend']['returncode'], 1)
        self.assertTrue(all(v is None for v in manifest['counters'].values()))
        self.assertFalse(any(call[0] == 'timeout' for call in self.recorded()))
        self.assertIn('SECRET', (session / 'tcpdump.stderr').read_text())

    def test_invalid_arguments_have_no_side_effects(self):
        for extra in [('--duration', '0'), ('--duration', '301'), ('--duration', '1.5'),
                      ('--max-packets', '0'), ('--max-packets', '2001'), ('--port', '0'),
                      ('--port', '65536'), ('--source', '::1'), ('--host', 'x or udp'),
                      ('--source', '192.0.2.999'), ('--interface', '-x'),
                      ('--output', '/tmp/unrelated'), ('--output', 'capturas/../escape'),
                      ('--output', 'capturas/a/b'), ('--output', 'capturas/..')]:
            with self.subTest(extra=extra):
                result = self.capture(*extra)
                self.assertEqual((result.returncode, result.stdout, result.stderr),
                                 (1, '', 'invalid arguments; use --help\n'))
                self.assertFalse((self.root / 'capturas').exists())
                self.assertEqual(self.recorded(), [])

    def test_existing_output_unchanged(self):
        folder = self.root / 'capturas/session'
        (self.root / 'capturas').mkdir(mode=0o700)
        folder.mkdir(mode=0o700)
        sentinel = folder / 'capture.pcap'
        sentinel.write_bytes(b'original')
        before = folder.stat().st_mode
        self.assertNotEqual(self.capture().returncode, 0)
        self.assertEqual(sentinel.read_bytes(), b'original')
        self.assertEqual(folder.stat().st_mode, before)
        self.assertEqual(self.recorded(), [])

    def test_symlink_ancestor_rejected(self):
        target = self.root / 'untouched'
        target.mkdir()
        (self.root / 'capturas').symlink_to(target, target_is_directory=True)
        self.assertNotEqual(self.capture().returncode, 0)
        self.assertEqual(list(target.iterdir()), [])
        self.assertEqual(self.recorded(), [])

    def test_symlink_session_rejected(self):
        (self.root / 'capturas').mkdir(mode=0o700)
        target = self.root / 'untouched'
        target.mkdir()
        (self.root / 'capturas/session').symlink_to(target, target_is_directory=True)
        self.assertNotEqual(self.capture().returncode, 0)
        self.assertEqual(list(target.iterdir()), [])
        self.assertEqual(self.recorded(), [])

    def test_nonprivate_parent_rejected_without_chmod(self):
        parent = self.root / 'capturas'
        parent.mkdir(mode=0o755)
        before = parent.stat().st_mode
        self.assertNotEqual(self.capture().returncode, 0)
        self.assertEqual(parent.stat().st_mode, before)
        self.assertEqual(list(parent.iterdir()), [])

    def test_backend_failures_remain_private_failed_artifacts(self):
        # Each failure gets its own exclusive session, preserving all prior evidence.
        preserved = {}
        for index, mode in enumerate(('permission', 'backendfail', 'badheader', 'nostart', 'nocounters', 'timeoutbadheader')):
            result = self.capture('--output', f'capturas/fail{index}', mode=mode)
            self.assertEqual((result.returncode, result.stdout, result.stderr),
                             (1, '', 'capture failed; private diagnostic retained\n'), mode)
            for path, data in preserved.items():
                self.assertEqual(path.read_bytes(), data)
            session = self.root / f'capturas/fail{index}'
            manifest = json.loads((session / 'manifest.json').read_text())
            self.assertEqual(manifest['state'], 'failed')
            if mode in ('permission', 'nocounters'):
                self.assertEqual(manifest['counters'], dict(captured=None, received_by_filter=None, dropped_by_kernel=None))
            for path in session.iterdir():
                self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)
                preserved[path] = path.read_bytes()


if __name__ == '__main__':
    unittest.main()
