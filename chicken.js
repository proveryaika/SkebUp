const CHK_LEVELS = {
  easy:   { mults: [1.15, 1.35, 1.65, 2.10, 2.80, 4.00], failBase: 0.62 },
  med:    { mults: [1.30, 1.80, 2.60, 4.00, 6.80, 12.0], failBase: 0.70 },
  hard:   { mults: [1.60, 2.80, 5.20, 10.0, 22.0, 50.0], failBase: 0.78 },
  insane: { mults: [2.20, 5.50, 15.0, 45.0, 140,  500 ], failBase: 0.86 }
};
let chkDiff = 'easy', chkActive = false, chkBet = 0, chkLane = -1, chkCrashedLane = -1;
let chkAnimId = null, chkCars = [], chkFeathers = [], chkChickenX = 24, chkTargetX = 24, chkHop = 0;

function setChkBet(v) { if (!chkActive) document.getElementById('chkBetInput').value = v; }
function setChickenDiff(d) {
  if (chkActive) return;
  chkDiff = d;
  document.querySelectorAll('.chk-diff').forEach(b => b.classList.toggle('active', b.dataset.d === d));
  chkLane = -1; chkCrashedLane = -1; chkChickenX = 24; chkTargetX = 24;
}
function initChickenView() {
  if (!chkCars.length) {
    const colors = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#a855f7', '#ec4899'];
    for (let i = 0; i < 6; i++) chkCars.push({ lane: i, y: Math.random() * 210, speed: 1.4 + (i % 3) * 0.65, dir: i % 2 === 0 ? 1 : -1, color: colors[i], killer: false });
  }
  if (!chkAnimId) renderChickenLoop();
}
function drawChickenSprite(ctx, x, y, hopOffset, dead) {
  ctx.save(); ctx.translate(x, y - hopOffset);
  if (dead) ctx.rotate(1.4);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 12 + hopOffset, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(-3, 13); ctx.moveTo(3, 8); ctx.lineTo(3, 13); ctx.stroke();
  ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(0, 2, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.ellipse(-2, 3, 5.5, 3.5, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(5, -7, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(3, -14, 2.3, 0, Math.PI * 2); ctx.arc(6, -14.5, 2.5, 0, Math.PI * 2); ctx.arc(8.5, -13.5, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(11, -8); ctx.lineTo(16, -6.5); ctx.lineTo(11, -5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(7, -8, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawTrafficCone(ctx, x, y) {
  ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x - 6, y + 6); ctx.lineTo(x + 6, y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 3.5, y - 2, 7, 2.5);
}
function renderChickenLoop() {
  const c = document.getElementById('chickenCanvas');
  if (c) {
    const ctx = c.getContext('2d'), W = 340, H = 210, startW = 46, finishW = 42, laneW = (W - startW - finishW) / 6;
    const mults = CHK_LEVELS[chkDiff].mults;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, startW, H);
    ctx.fillStyle = '#14532d'; ctx.fillRect(W - finishW, 0, finishW, H);
    for (let i = 0; i < 6; i++) {
      const lx = startW + i * laneW;
      ctx.fillStyle = i % 2 === 0 ? '#111827' : '#161e2e'; ctx.fillRect(lx, 0, laneW, H);
      ctx.strokeStyle = 'rgba(148,163,184,0.25)'; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(lx + laneW, 0); ctx.lineTo(lx + laneW, H); ctx.stroke(); ctx.setLineDash([]);
      const passed = i <= chkLane && chkCrashedLane !== i;
      ctx.fillStyle = passed ? '#2563eb' : '#1e293b';
      ctx.beginPath(); ctx.roundRect(lx + 4, 8, laneW - 8, 22, 6); ctx.fill();
      ctx.fillStyle = passed ? '#fff' : '#94a3b8'; ctx.font = '800 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(mults[i] + 'x', lx + laneW / 2, 22);
      if (passed) drawTrafficCone(ctx, lx + laneW / 2, 68);
    }
    for (const car of chkCars) {
      const lx = startW + car.lane * laneW + laneW / 2;
      const isBlocked = car.lane <= chkLane && chkCrashedLane !== car.lane && !car.killer;
      if (!isBlocked) {
        car.y += car.speed * car.dir;
        if (car.dir === 1 && car.y > H + 35) car.y = -35;
        if (car.dir === -1 && car.y < -35) car.y = H + 35;
      } else {
        if (car.dir === 1 && car.y > 26 && car.y < 52) car.y = 26;
        if (car.dir === -1 && car.y < 145 && car.y > 85) car.y = 145;
      }
      ctx.save(); ctx.translate(lx, car.y);
      ctx.fillStyle = car.color; ctx.beginPath(); ctx.roundRect(-10, -18, 20, 36, 5); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-7, -9, 14, 16);
      ctx.fillStyle = '#fef08a'; const fy = car.dir === 1 ? 15 : -18;
      ctx.fillRect(-8, fy, 4, 3); ctx.fillRect(4, fy, 4, 3); ctx.restore();
    }
    if (Math.abs(chkTargetX - chkChickenX) > 0.5) {
      chkChickenX += (chkTargetX - chkChickenX) * 0.22;
      chkHop = Math.sin(((chkTargetX - chkChickenX) / laneW) * Math.PI) * 10;
    } else { chkChickenX = chkTargetX; chkHop = 0; }
    drawChickenSprite(ctx, chkChickenX, 112, Math.abs(chkHop), chkCrashedLane !== -1);
    for (let i = chkFeathers.length - 1; i >= 0; i--) {
      const f = chkFeathers[i]; f.x += f.vx; f.y += f.vy; f.life -= 0.03;
      if (f.life <= 0) { chkFeathers.splice(i, 1); continue; }
      ctx.globalAlpha = f.life; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 4, 2, f.rot, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  chkAnimId = requestAnimationFrame(renderChickenLoop);
}
async function handleChickenStep() {
  const stepBtn = document.getElementById('chkStepBtn'), cashBtn = document.getElementById('chkCashBtn');
  const startW = 46, finishW = 42, laneW = (340 - startW - finishW) / 6;
  if (!chkActive) {
    const bet = Number(document.getElementById('chkBetInput').value);
    if (!bet || bet <= 0 || bet > currentBalance) return showToast('Недостаточно ⭐ на балансе');
    stepBtn.disabled = true;
    const { data, error } = await sb.rpc('chicken_start', { p_tg_id: tgUser.id, p_bet: bet });
    stepBtn.disabled = false;
    if (error || data?.error) return showToast(data?.error || 'Ошибка старта');
    updateBalanceDisplay(data.balance);
    chkBet = bet; chkLane = -1; chkCrashedLane = -1; chkChickenX = 24; chkTargetX = 24;
    chkCars.forEach(c => c.killer = false); chkActive = true;
    document.getElementById('chkCurMultBadge').textContent = '1.00x';
    stepBtn.textContent = 'Шаг вперёд'; cashBtn.disabled = true; cashBtn.textContent = 'Забрать';
    return;
  }
  const nextLane = chkLane + 1;
  if (nextLane >= 6) return;
  const cfg = CHK_LEVELS[chkDiff];
  const isHit = Math.random() < Math.min(0.94, cfg.failBase + nextLane * 0.06);
  chkLane = nextLane; chkTargetX = startW + nextLane * laneW + laneW / 2;
  if (isHit) {
    chkActive = false; chkCrashedLane = nextLane; stepBtn.disabled = true; cashBtn.disabled = true;
    const car = chkCars.find(c => c.lane === nextLane);
    if (car) { car.killer = true; car.dir = 1; car.y = 85; car.speed = 6; }
    for (let i = 0; i < 18; i++) chkFeathers.push({ x: chkTargetX, y: 112, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, rot: Math.random() * 3, life: 1 });
    if (tg?.HapticFeedback) tg.HapticFeedback.notificationOccurred('error');
    showToast('Курочку сбила машина! Ставка сгорела');
    document.getElementById('chkCurMultBadge').textContent = '0.00x';
    const { data } = await sb.rpc('chicken_finish', { p_tg_id: tgUser.id, p_bet: chkBet, p_payout: 0 });
    if (data?.user) updateUserStatsUI(data.user);
    stepBtn.textContent = 'Играть'; stepBtn.disabled = false;
  } else {
    const curMult = cfg.mults[nextLane], winSum = +(chkBet * curMult).toFixed(2);
    document.getElementById('chkCurMultBadge').textContent = curMult.toFixed(2) + 'x';
    if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
    if (nextLane === 5) { chkTargetX = 320; await handleChickenCashout(); }
    else { cashBtn.disabled = false; cashBtn.textContent = `Забрать ${winSum} ⭐`; }
  }
}
async function handleChickenCashout() {
  if (!chkActive || chkLane < 0) return;
  chkActive = false;
  const stepBtn = document.getElementById('chkStepBtn'), cashBtn = document.getElementById('chkCashBtn');
  stepBtn.disabled = true; cashBtn.disabled = true;
  const mult = CHK_LEVELS[chkDiff].mults[chkLane], payout = +(chkBet * mult).toFixed(2);
  chkTargetX = 320;
  const { data } = await sb.rpc('chicken_finish', { p_tg_id: tgUser.id, p_bet: chkBet, p_payout: payout });
  if (data?.user) updateUserStatsUI(data.user);
  showToast(`Победа! Забрано +${payout.toFixed(2)} ⭐ (${mult}x)`);
  stepBtn.textContent = 'Играть'; stepBtn.disabled = false; cashBtn.textContent = 'Забрать';
}
