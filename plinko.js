const PLINKO_ROWS = 10;
const PLINKO_MULTS = [15, 5, 2.5, 1.2, 0.5, 0.5, 0.5, 1.2, 2.5, 5, 15];
let plinkoSoundOn = true, plinkoActiveBalls = 0, plinkoCtx = null, plinkoPins = [], plinkoBalls = [], plinkoRipples = [], plinkoAnimId = null, audioCtx = null;

function playPegSound(rowIdx) {
  if (!plinkoSoundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'sine';
    const f = 520 + rowIdx * 48 + (Math.random() * 24 - 12);
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.55, now + 0.065);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.075);
  } catch (e) {}
}

function playBucketSound(mult) {
  if (!plinkoSoundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const now = audioCtx.currentTime, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(mult >= 1 ? 780 : 310, now);
    osc.frequency.exponentialRampToValueAtTime(mult >= 1 ? 1040 : 210, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.19);
  } catch (e) {}
}

function togglePlinkoSound() {
  plinkoSoundOn = !plinkoSoundOn;
  document.getElementById('plinkoSoundBtn').textContent = plinkoSoundOn ? 'Звук: ВКЛ' : 'Звук: ВЫКЛ';
}
function setPlinkoBet(v) { document.getElementById('plinkoBetInput').value = v; }
function initPlinkoScene() {
  const canvas = document.getElementById('plinkoCanvas');
  if (!canvas) return;
  plinkoCtx = canvas.getContext('2d');
  plinkoPins = [];
  for (let r = 0; r < PLINKO_ROWS; r++) {
    const count = r + 3, startX = (canvas.width - (count - 1) * 27) / 2, rowPins = [];
    for (let c = 0; c < count; c++) rowPins.push({ x: startX + c * 27, y: 36 + r * 25, glow: 0 });
    plinkoPins.push(rowPins);
  }
  document.getElementById('plinkoBuckets').innerHTML = PLINKO_MULTS.map((m, i) =>
    `<div class="p-bucket ${m >= 5 ? 'edge' : (m === 0.5 ? 'mid' : '')}" id="pBuck_${i}">${m}x</div>`
  ).join('');
  if (!plinkoAnimId) renderPlinkoLoop();
}

function generateBiasedPlinkoPath(betAmt = 20) {
  const mode = typeof getHouseBias === 'function' ? getHouseBias(betAmt) : 'normal';
  const r = Math.random();
  let targetBucket = 5;
  if (mode === 'lucky') {
    targetBucket = r < 0.78 ? (Math.random() < 0.65 ? (Math.random() < 0.5 ? 3 : 7) : (Math.random() < 0.5 ? 2 : 8)) : [4, 5, 6][Math.floor(Math.random() * 3)];
  } else if (mode === 'hard_lock') {
    targetBucket = r < 0.99 ? [4, 5, 6][Math.floor(Math.random() * 3)] : (Math.random() < 0.5 ? 3 : 7);
  } else if (mode === 'rigged') {
    targetBucket = r < 0.95 ? [4, 5, 6][Math.floor(Math.random() * 3)] : (Math.random() < 0.5 ? 3 : 7);
  } else {
    targetBucket = r < 0.89 ? [4, 5, 6][Math.floor(Math.random() * 3)] : (Math.random() < 0.5 ? 3 : 7);
  }
  const dirs = Array(PLINKO_ROWS).fill(0);
  for (let i = 0; i < targetBucket; i++) dirs[i] = 1;
  for (let i = dirs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [dirs[i], dirs[j]] = [dirs[j], dirs[i]]; }
  return { dirs, targetBucket };
}

async function dropPlinkoBall() {
  const bet = Number(document.getElementById('plinkoBetInput').value);
  if (!bet || bet <= 0 || bet > currentBalance) return showToast('Недостаточно ⭐ на балансе');
  const { dirs, targetBucket } = generateBiasedPlinkoPath(bet), mult = PLINKO_MULTS[targetBucket];
  const { data, error } = await sb.rpc('play_plinko_tx', { p_tg_id: tgUser.id, p_bet: bet, p_mult: mult });
  if (error || data?.error) return showToast(data?.error || 'Ошибка ставки');
  updateBalanceDisplay(Math.max(0, currentBalance - bet));
  plinkoActiveBalls++;
  const waypoints = [{ x: 170 + (Math.random() * 6 - 3), y: 12 }];
  let colIdx = 1;
  for (let r = 0; r < PLINKO_ROWS; r++) {
    const pin = plinkoPins[r][colIdx];
    waypoints.push({ x: pin.x, y: pin.y - 7, pinRow: r, pinCol: colIdx });
    colIdx += dirs[r];
  }
  const lastRow = plinkoPins[PLINKO_ROWS - 1];
  waypoints.push({ x: (lastRow[targetBucket].x + lastRow[targetBucket + 1].x) / 2, y: 294 });
  plinkoBalls.push({ waypoints, seg: 0, t: 0, x: waypoints[0].x, y: waypoints[0].y, trail: [], targetBucket, mult, finalUser: data.user });
}
function renderPlinkoLoop() {
  const canvas = document.getElementById('plinkoCanvas');
  if (!canvas || !plinkoCtx) return;
  const ctx = plinkoCtx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = plinkoRipples.length - 1; i >= 0; i--) {
    const rp = plinkoRipples[i]; rp.r += 0.9; rp.alpha -= 0.045;
    if (rp.alpha <= 0) { plinkoRipples.splice(i, 1); continue; }
    ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(96,165,250,${rp.alpha})`; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (let r = 0; r < plinkoPins.length; r++) {
    for (let c = 0; c < plinkoPins[r].length; c++) {
      const p = plinkoPins[r][c]; if (p.glow > 0) p.glow = Math.max(0, p.glow - 0.06);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = p.glow > 0 ? '#60a5fa' : '#475569'; ctx.fill();
    }
  }
  for (let i = plinkoBalls.length - 1; i >= 0; i--) {
    const b = plinkoBalls[i]; b.t += 0.115;
    if (b.t >= 1) {
      b.t = 0; b.seg++;
      const wp = b.waypoints[b.seg];
      if (wp && wp.pinRow !== undefined) {
        const pin = plinkoPins[wp.pinRow][wp.pinCol]; pin.glow = 1;
        plinkoRipples.push({ x: pin.x, y: pin.y, r: 4, alpha: 0.7 });
        playPegSound(wp.pinRow);
        if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
      }
    }
    if (b.seg >= b.waypoints.length - 1) {
      playBucketSound(b.mult);
      const bEl = document.getElementById(`pBuck_${b.targetBucket}`);
      if (bEl) { bEl.classList.add('hit'); setTimeout(() => bEl.classList.remove('hit'), 260); }
      plinkoActiveBalls = Math.max(0, plinkoActiveBalls - 1);
      if (plinkoActiveBalls === 0 && b.finalUser) updateUserStatsUI(b.finalUser);
      plinkoBalls.splice(i, 1); continue;
    }
    const p0 = b.waypoints[b.seg], p1 = b.waypoints[b.seg + 1];
    b.x = p0.x + (p1.x - p0.x) * b.t;
    b.y = p0.y + (p1.y - p0.y) * (b.t * b.t * 0.4 + b.t * 0.6) - Math.sin(b.t * Math.PI) * 6.5;
    b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 7) b.trail.shift();
    for (let k = 0; k < b.trail.length; k++) {
      const tr = b.trail[k], ratio = (k + 1) / b.trail.length;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 6.5 * ratio, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(59,130,246,${0.18 * ratio})`; ctx.fill();
    }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    const grad = ctx.createRadialGradient(b.x - 2.6, b.y - 2.6, 1, b.x, b.y, 7.5);
    grad.addColorStop(0, '#bfdbfe'); grad.addColorStop(0.35, '#3b82f6'); grad.addColorStop(1, '#1e3a8a');
    ctx.beginPath(); ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(b.x - 2.5, b.y - 2.5, 2.1, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  }
  plinkoAnimId = requestAnimationFrame(renderPlinkoLoop);
}
