const state = { total: 0, success: 0, failed: 0, replicas: new Map(), log: [], history: [] };
const $ = (selector) => document.querySelector(selector);

function formatTime(date) {
  return date.toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function getHostname(text) {
  const match = text.match(/Hostname:\s*([^\s]+)/i);
  return match ? match[1] : 'respuesta-sin-hostname';
}

function updateMetrics() {
  $('#total-requests').textContent = state.total;
  $('#successful-requests').textContent = state.success;
  $('#failed-requests').textContent = state.failed;
  $('#replica-count').textContent = state.replicas.size;
  $('#success-rate').textContent = state.total ? `${Math.round((state.success / state.total) * 100)}%` : '0%';
  $('#replica-summary').textContent = `${state.replicas.size} detectada${state.replicas.size === 1 ? '' : 's'}`;
}

function drawReplicas() {
  const list = $('#replica-list');
  if (!state.replicas.size) {
    list.innerHTML = '<div class="empty-state">Genera una solicitud para descubrir las réplicas.</div>';
    return;
  }
  list.innerHTML = [...state.replicas.entries()].map(([hostname, count], index) => `
    <div class="replica-item">
      <div class="replica-name"><span class="replica-icon">${String(index + 1).padStart(2, '0')}</span>${hostname}</div>
      <span class="replica-status">● ${count} respuesta${count === 1 ? '' : 's'}</span>
    </div>`).join('');
}

function drawChart() {
  const bars = $('#chart-bars');
  const values = state.history.length ? state.history.slice(-10) : [0];
  const max = Math.max(...values, 1);
  bars.innerHTML = values.map((value) => `<span class="bar" style="height:${Math.max(4, (value / max) * 100)}%" title="${value} solicitud${value === 1 ? '' : 'es'}"></span>`).join('');
}

function drawLog() {
  const body = $('#request-log-body');
  if (!state.log.length) {
    body.innerHTML = '<tr><td colspan="5" class="empty-row">Todavía no hay solicitudes registradas.</td></tr>';
    return;
  }
  body.innerHTML = state.log.slice(0, 8).map((entry) => `
    <tr><td><span class="ok">${entry.ok ? '● OK' : '● ERROR'}</span></td><td><span class="hostname">${entry.hostname}</span></td><td>/api/</td><td>${entry.time}</td><td><span class="latency">${entry.latency} ms</span></td></tr>`).join('');
}

function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

async function requestReplica() {
  const started = performance.now();
  state.total += 1;
  try {
    const response = await fetch(`/api/?t=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    const hostname = getHostname(text);
    const latency = Math.round(performance.now() - started);
    state.success += 1;
    state.replicas.set(hostname, (state.replicas.get(hostname) || 0) + 1);
    state.history.push(1);
    state.log.unshift({ ok: true, hostname, latency, time: formatTime(new Date()) });
    notify(`Solicitud atendida por ${hostname}`);
  } catch (error) {
    const latency = Math.round(performance.now() - started);
    state.failed += 1;
    state.history.push(0);
    state.log.unshift({ ok: false, hostname: 'sin respuesta', latency, time: formatTime(new Date()) });
    notify('La solicitud falló; revisa el estado de las réplicas.');
  }
  updateMetrics(); drawReplicas(); drawChart(); drawLog();
}

$('#request-one').addEventListener('click', requestReplica);
$('#request-burst').addEventListener('click', async () => {
  $('#request-burst').disabled = true;
  for (let i = 0; i < 10; i += 1) await requestReplica();
  $('#request-burst').disabled = false;
});
$('#clear-log').addEventListener('click', () => { state.log = []; drawLog(); notify('Registro limpiado'); });

updateMetrics(); drawReplicas(); drawChart(); drawLog();
