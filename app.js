document.addEventListener('DOMContentLoaded', () => {
  const display = document.getElementById('display');
  const startPauseBtn = document.getElementById('startPause');
  const lapBtn = document.getElementById('lapBtn');
  const resetBtn = document.getElementById('resetBtn');
  const lapsContainer = document.getElementById('laps');
  const recentResetsContainer = document.getElementById('recentResets');

  let running = false;
  let startTime = 0; // performance.now when started
  let elapsed = 0;   // ms accumulated while paused
  let rafId = null;
  let laps = [];     // { index, timeMs, splitMs }
  let recentResets = []; // keep last 5

  function fmt(ms){
    const total = Math.floor(ms);
    const minutes = Math.floor(total / 60000);
    const seconds = Math.floor((total % 60000) / 1000);
    const milliseconds = total % 1000;
    return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${String(milliseconds).padStart(3,'0')}`;
  }

  function update(){
    const now = performance.now();
    const current = elapsed + (now - startTime);
    display.textContent = fmt(current);
    rafId = requestAnimationFrame(update);
  }

  function start(){
    if(running) return;
    running = true;
    startTime = performance.now();
    startPauseBtn.textContent = 'Pause';
    startPauseBtn.classList.remove('btn-start');
    startPauseBtn.classList.add('btn-pause');
    lapBtn.disabled = false;
    resetBtn.disabled = false;
    rafId = requestAnimationFrame(update);
  }

  function pause(){
    if(!running) return;
    running = false;
    cancelAnimationFrame(rafId);
    elapsed += performance.now() - startTime;
    startPauseBtn.textContent = 'Start';
    startPauseBtn.classList.remove('btn-pause');
    startPauseBtn.classList.add('btn-start');
  }

  function toggle(){
    running ? pause() : start();
  }

  function renderLaps(){
    lapsContainer.innerHTML = '';
    if(laps.length === 0){
      lapsContainer.innerHTML = '<div style="color:var(--muted); text-align:center; padding:18px">No laps yet — take one!</div>';
      return;
    }

    // compute fastest/slowest split indices (for styling only)
    let fastestIdx = 0, slowestIdx = 0;
    for(let i=0;i<laps.length;i++){
      if(laps[i].splitMs < laps[fastestIdx].splitMs) fastestIdx = i;
      if(laps[i].splitMs > laps[slowestIdx].splitMs) slowestIdx = i;
    }

    for(let i=laps.length-1;i>=0;i--){
      const lap = laps[i];
      const row = document.createElement('div');
      row.className = 'lap-item';

      const left = document.createElement('div');
      left.style.display='flex'; left.style.alignItems='center';
      const idx = document.createElement('div'); idx.className='lap-index'; idx.textContent = `#${lap.index}`;
      const main = document.createElement('div'); main.innerHTML = `<div style="font-weight:700">${fmt(lap.splitMs)}</div><div style="font-size:12px;color:var(--muted);">Total ${fmt(lap.timeMs)}</div>`;
      left.appendChild(idx); left.appendChild(main);

      const right = document.createElement('div');
      right.style.display='flex'; right.style.alignItems='center'; right.style.gap='8px';
      const del = document.createElement('button'); del.textContent='Delete'; del.className='btn-reset'; del.style.padding='6px 8px';
      del.onclick = ()=>{ laps.splice(i,1); for(let j=0;j<laps.length;j++) laps[j].index = j+1; renderLaps(); };

      // highlight fastest/slowest
      if(i === fastestIdx) main.querySelector('div').classList.add('fast');
      if(i === slowestIdx) main.querySelector('div').classList.add('slow');

      right.appendChild(del);
      row.appendChild(left); row.appendChild(right);
      lapsContainer.appendChild(row);
    }
  }

  function recordLap(){
    const nowMs = running ? (elapsed + (performance.now() - startTime)) : elapsed;
    const lastTotal = laps.length ? laps[laps.length-1].timeMs : 0;
    const splitMs = nowMs - lastTotal;
    const lap = { index: laps.length + 1, timeMs: nowMs, splitMs };
    laps.push(lap);
    renderLaps();
  }

  function renderRecentResets(){
    recentResetsContainer.innerHTML = '';
    if(recentResets.length === 0){
      recentResetsContainer.textContent = 'No resets yet.';
      return;
    }
    for(let i=recentResets.length-1;i>=0;i--){
      const r = recentResets[i];
      const el = document.createElement('div');
      el.style.padding = '6px 4px';
      el.style.borderBottom = '1px solid rgba(255,255,255,0.02)';
      el.innerHTML = `<div style="font-weight:700">${r.when}</div><div style="font-size:12px;color:var(--muted)">Total: ${fmt(r.totalMs)} — Laps: ${r.lapsCount}</div>`;
      recentResetsContainer.appendChild(el);
    }
  }

  function resetStopwatch(){
    // determine if there's something to save
    const currentTotal = running ? (elapsed + (performance.now() - startTime)) : elapsed;
    const hadTime = currentTotal > 0 || laps.length > 0;
    if(hadTime){
      // if laps exist, use last lap's total; otherwise use currentTotal
      const total = laps.length > 0 ? laps[laps.length - 1].timeMs : currentTotal;
      recentResets.push({ when: new Date().toLocaleString(), totalMs: total, lapsCount: laps.length });
      if(recentResets.length > 5) recentResets.shift(); // keep last 5 (oldest removed)
      renderRecentResets();
    }

    pause();
    elapsed = 0;
    laps = [];
    renderLaps();
    display.textContent = '00:00.000';
    resetBtn.disabled = true;
    lapBtn.disabled = true;
  }

  // Attach controls
  startPauseBtn.addEventListener('click', toggle);
  lapBtn.addEventListener('click', recordLap);
  resetBtn.addEventListener('click', ()=>{ if(confirm('Reset stopwatch and clear laps?')) resetStopwatch(); });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e)=>{
    if(e.code === 'Space'){ e.preventDefault(); toggle(); }
    if(e.key.toLowerCase() === 'l'){ if(!e.repeat) recordLap(); }
    if(e.key.toLowerCase() === 'r'){ if(!e.repeat) { if(confirm('Reset stopwatch and clear laps?')) resetStopwatch(); } }
  });

  // initialize UI
  renderLaps();
  renderRecentResets();
});
