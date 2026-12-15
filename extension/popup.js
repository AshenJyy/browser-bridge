import { pairingInput } from './bridge-utils.mjs';

const $ = id => document.getElementById(id);
$('version').textContent = 'v' + chrome.runtime.getManifest().version;
let current;

function render(state) {
  const { connected, paired, enabled, port, tabs, problem, automatic } = state;
  $('state').textContent = !enabled ? '已暂停' : connected ? '已连接'
    : problem === 'token' ? '需要重新配对' : problem ? '需要更新' : !paired ? '等待自动配对' : '等待本地服务';
  $('statusBox').className = connected ? 'online' : !enabled ? 'paused' : '';
  $('description').textContent = !enabled ? '已释放所有标签页，网页仍保持打开。' : state.status;
  $('address').textContent = automatic ? '本机 · 自动配对' : '127.0.0.1:' + port;
  $('instance').textContent = state.instanceId;
  $('sessions').hidden = !paired || !enabled;
  $('count').textContent = tabs.length;
  $('sessionList').replaceChildren(...(tabs.length ? tabs : [null]).map(tab => {
    const item = document.createElement('li');
    item.textContent = tab ? `${tab.client} · ${tab.sessionId.slice(0, 8)} · 标签 ${tab.tabId}` : '暂无受控标签页';
    return item;
  }));
  if (!current || current.port !== port) $('port').value = port;
  if (problem === 'token' && current?.problem !== problem) $('settings').open = true;
  $('settings').hidden = automatic && (connected || !enabled);
  $('auto').hidden = automatic;
  $('token').required = automatic || problem === 'token';
  $('token').placeholder = $('token').required ? '粘贴配对信息或令牌' : '留空沿用已有令牌';
  $('pairHint').textContent = tabs.length ? '更换令牌或端口会释放受控标签页。' : '';
  $('pairHint').hidden = !tabs.length;
  $('action').hidden = false;
  $('action').classList.toggle('secondary', enabled);
  $('action').textContent = !enabled ? '恢复连接' : tabs.length ? '暂停并释放全部标签页' : '暂停连接';
  current = state;
}

function watch() {
  const port = chrome.runtime.connect({ name: 'popup' });
  port.onMessage.addListener(render);
  port.onDisconnect.addListener(() => {
    $('state').textContent = '正在恢复状态…';
    $('statusBox').className = 'paused';
    $('action').hidden = true;
    setTimeout(watch, 1000);
  });
}

async function apply(type) {
  if ($('connect').disabled) return;
  $('auto').disabled = $('connect').disabled = $('action').disabled = true;
  $('message').textContent = '';
  try {
    const message = type === 'save'
      ? { type: 'configure', ...pairingInput($('token').value, $('port').value) }
      : { type, port: current.port };
    const response = await chrome.runtime.sendMessage(message);
    if (!response?.ok) throw new Error(response?.error?.message || '扩展未响应，请重新加载扩展。');
    if (type === 'save' || type === 'auto') {
      $('token').value = '';
      if (current?.problem !== 'token') $('settings').open = false;
    }
  } catch (error) {
    $('message').textContent = error.message;
  } finally {
    $('auto').disabled = $('connect').disabled = $('action').disabled = false;
  }
}

$('port').addEventListener('invalid', () => $('advanced').open = true);
$('pairForm').addEventListener('submit', event => {
  event.preventDefault();
  void apply('save');
});
$('action').addEventListener('click', () => void apply(current.enabled ? 'release_all' : 'resume'));
$('auto').addEventListener('click', () => void apply('auto'));
watch();
