import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';

test('extension preserves live tabs on repeat pairing and waits for correction after a rejected token', async t => {
  const sockets = [], detached = [];
  const noop = () => {}, ignored = { addListener: noop };
  const writes = [];
  const storage = { get: async () => ({}), set: async data => writes.push(data) };
  let message, alarm;
  const original = globalThis.WebSocket;
  t.after(() => { globalThis.WebSocket = original; delete globalThis.chrome; });
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  globalThis.chrome = {
    runtime: {
      id: 'test', getURL: path => 'chrome-extension://test/' + path, getManifest: () => ({ version: '2.1.0' }), onStartup: ignored, onConnect: ignored,
      onMessage: { addListener: fn => message = fn },
    },
    alarms: { create: async () => {}, clear: async () => {}, onAlarm: { addListener: fn => alarm = fn } },
    action: { setBadgeText: noop, setBadgeBackgroundColor: noop },
    storage: { local: storage, session: storage },
    tabs: { query: async () => [], get: async id => ({ id }), group: async () => 1, ungroup: noop, onRemoved: ignored },
    tabGroups: { update: noop },
    debugger: {
      getTargets: async () => [], attach: noop, sendCommand: noop, detach: ({ tabId }) => detached.push(tabId),
      onEvent: ignored, onDetach: ignored,
    },
  };
  globalThis.WebSocket = class {
    static CONNECTING = 0;
    static OPEN = 1;
    readyState = 0;
    constructor(url) { this.url = url; sockets.push(this); }
    open() { this.readyState = 1; this.onopen(); }
    send(data) { this.last = JSON.parse(data); }
    receive(data) { this.onmessage({ data: JSON.stringify(data) }); }
    close(code = 1000, reason = '') { this.readyState = 3; queueMicrotask(() => this.onclose({ code, reason })); }
  };
  await import('../extension/background.js');
  async function request(type, args) {
    const response = await new Promise(resolve => message({ type, ...args }, { id: 'test', url: 'chrome-extension://test/popup.html' }, resolve));
    assert.equal(response.ok, true, response.error?.message);
    return response.result;
  }
  const config = { port: 9321, token: 'a'.repeat(32) };
  assert.equal((await request('status')).paired, false);
  assert.equal(sockets.length, 0);
  await request('configure', config);
  const [ws] = sockets;
  assert.equal(ws.url, 'ws://127.0.0.1:9321/extension');
  ws.open();
  ws.receive({ type: 'welcome', protocol: 2, daemonId: 'bridge' });
  await flush();
  assert.equal((await request('status')).connected, true);
  ws.receive({ type: 'command', id: 'claim', action: 'claim', tabId: 8, session: { id: 'session', client: 'dsh' } });
  await flush();
  assert.equal(ws.last.ok, true);
  await request('configure', config);
  assert.equal(sockets.length, 1);
  assert.equal((await request('status')).tabs.length, 1);
  await request('release_all');
  assert.deepEqual(detached, [8]);
  assert.equal((await request('status')).enabled, false);
  await request('configure', { port: config.port, token: '' });
  sockets[1].open();
  assert.equal(sockets[1].last.token, config.token);
  sockets[1].close(1008, 'TOKEN_MISMATCH');
  await flush();
  t.mock.timers.tick(30000);
  alarm({ name: 'bridge-reconnect' });
  await flush();
  assert.equal(sockets.length, 2);

  // Switch back from manual fallback. Only the host may supply an automatic token.
  let secret = 'b'.repeat(64), calls = 0;
  chrome.runtime.sendNativeMessage = async (name, data) => {
    assert.equal(name, 'com.ashenjyy.browser_bridge');
    assert.deepEqual(data, { type: 'pair' });
    calls++;
    return { ok: true, port: 9310, token: secret };
  };
  await request('auto');
  assert.equal(sockets[2].url, 'ws://127.0.0.1:9310/extension');
  sockets[2].open();
  assert.equal(sockets[2].last.token, secret);
  sockets[2].close(1008, 'TOKEN_MISMATCH');
  await flush();
  secret = 'c'.repeat(64);
  t.mock.timers.tick(1000);
  await flush();
  sockets[3].open();
  assert.equal(sockets[3].last.token, secret);
  sockets[3].receive({ type: 'welcome', protocol: 2, daemonId: 'new' });
  await flush();
  assert.equal((await request('status')).connected, true);
  await request('release_all');
  alarm({ name: 'bridge-reconnect' });
  await flush();
  assert.equal(calls, 2);
  await request('resume');
  assert.equal(calls, 3);
  assert.equal(sockets.length, 5);
  assert.doesNotMatch(JSON.stringify([writes, await request('status')]), /b{64}|c{64}/);
});
