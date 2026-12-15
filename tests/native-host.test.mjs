import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

test('Windows native host only returns a local pairing token to the registered extension', {
  skip: process.platform !== 'win32',
}, async t => {
  const work = resolve('work');
  await mkdir(work, { recursive: true });
  const root = await mkdtemp(join(work, 'native-host-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataDir = join(root, '测试 data');
  const shell = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const registered = spawnSync(shell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
    '-File', resolve('scripts/Register-NativeHost.ps1'), '-DryRunDirectory', root,
    '-DataDirectory', dataDir, '-Port', '9321'], { windowsHide: true, encoding: 'utf8' });
  assert.equal(registered.status, 0, registered.error?.message || registered.stdout + registered.stderr);
  const manifest = JSON.parse(await readFile(join(root, 'com.ashenjyy.browser_bridge.json'), 'utf8'));
  const host = manifest.path;
  const { key } = JSON.parse(await readFile('extension/manifest.json', 'utf8'));
  const id = createHash('sha256').update(Buffer.from(key, 'base64')).digest('hex').slice(0, 32)
    .replace(/./g, n => String.fromCharCode(97 + parseInt(n, 16)));
  const origin = `chrome-extension://${id}/`;
  assert.deepEqual(manifest.allowed_origins, [origin]);
  const token = 'ab12'.repeat(16), port = 9321;
  const settings = join(root, 'native-settings.json');
  const unavailable = { ok: false, error: 'NOT_READY' };
  function pair(message = { type: 'pair' }, sender = origin, length) {
    const body = Buffer.from(JSON.stringify(message));
    const input = Buffer.alloc(4 + body.length);
    input.writeUInt32LE(length ?? body.length);
    body.copy(input, 4);
    const result = spawnSync(host, [sender, '--parent-window=0'], { input, windowsHide: true, timeout: 5000 });
    assert.equal(result.status, 0, result.error?.message);
    assert.equal(result.stderr.length, 0);
    assert.equal(result.stdout.readUInt32LE(), result.stdout.length - 4);
    return JSON.parse(result.stdout.subarray(4).toString());
  }

  await mkdir(dataDir);
  assert.deepEqual(JSON.parse(await readFile(settings, 'utf8')), { port, dataDir });
  assert.deepEqual(pair(), unavailable);
  await writeFile(join(dataDir, 'token'), token + '\n');
  assert.deepEqual(pair(), { ok: true, token, port });
  assert.deepEqual(pair(undefined, origin + 'other'), unavailable);
  assert.deepEqual(pair({ type: 'status' }), unavailable);
  assert.deepEqual(pair({ type: 'pair', dataDir }), unavailable);
  assert.deepEqual(pair(undefined, origin, 0xffffffff), unavailable);
  assert.deepEqual(pair(undefined, origin, 512), unavailable);
  await writeFile(join(dataDir, 'token'), token.toUpperCase());
  assert.deepEqual(pair(), unavailable);
  await writeFile(join(dataDir, 'token'), token);
  await writeFile(settings, JSON.stringify({ port: 65536, dataDir }));
  assert.deepEqual(pair(), unavailable);
});
