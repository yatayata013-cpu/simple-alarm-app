const currentTimeEl = document.getElementById('current-time');
const alarmTimeInput = document.getElementById('alarm-time');
const setBtn = document.getElementById('set-btn');
const cancelBtn = document.getElementById('cancel-btn');
const stopBtn = document.getElementById('stop-btn');
const alarmsList = document.getElementById('alarms');
const ringingEl = document.getElementById('ringing');

let alarms = [];
let audioCtx = null;
let ringingNodes = [];

function pad(n) {
  return String(n).padStart(2, '0');
}

function getNow() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function tickClock() {
  currentTimeEl.textContent = getNow();
}

function checkAlarms() {
  const now = getNow();
  const nowHM = now.slice(0, 5);
  const nowSec = now.slice(6, 8);

  alarms.forEach((alarm, i) => {
    if (!alarm.triggered && alarm.time === nowHM && nowSec === '00') {
      alarm.triggered = true;
      renderAlarms();
      startRinging();
    }
  });
}

function startRinging() {
  ringingEl.classList.remove('hidden');
  playBeep();
}

function stopRinging() {
  ringingEl.classList.add('hidden');
  stopBeep();
  alarms = alarms.filter(a => !a.triggered);
  renderAlarms();
  updateCancelBtn();
}

function playBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function beepOnce() {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.6, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.5);
    ringingNodes.push(osc);
  }

  beepOnce();
  const interval = setInterval(() => {
    if (audioCtx && audioCtx.state !== 'closed') {
      beepOnce();
    } else {
      clearInterval(interval);
    }
  }, 800);
  ringingNodes.push({ stop: () => clearInterval(interval) });
}

function stopBeep() {
  ringingNodes.forEach(n => { try { n.stop(); } catch (_) {} });
  ringingNodes = [];
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
}

function addAlarm(time) {
  if (alarms.find(a => a.time === time)) return;
  alarms.push({ time, triggered: false });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  renderAlarms();
  updateCancelBtn();
}

function removeAlarm(time) {
  alarms = alarms.filter(a => a.time !== time);
  renderAlarms();
  updateCancelBtn();
}

function renderAlarms() {
  alarmsList.innerHTML = '';
  alarms.forEach(alarm => {
    const li = document.createElement('li');
    if (alarm.triggered) li.classList.add('active');

    const span = document.createElement('span');
    span.textContent = alarm.time;

    const del = document.createElement('button');
    del.className = 'delete-btn';
    del.textContent = '✕';
    del.addEventListener('click', () => removeAlarm(alarm.time));

    li.append(span, del);
    alarmsList.appendChild(li);
  });
}

function updateCancelBtn() {
  cancelBtn.disabled = alarms.length === 0;
}

setBtn.addEventListener('click', () => {
  const t = alarmTimeInput.value;
  if (!t) return;
  addAlarm(t);
  alarmTimeInput.value = '';
});

cancelBtn.addEventListener('click', () => {
  alarms = [];
  renderAlarms();
  updateCancelBtn();
});

stopBtn.addEventListener('click', stopRinging);

setInterval(() => {
  tickClock();
  checkAlarms();
}, 1000);

tickClock();
