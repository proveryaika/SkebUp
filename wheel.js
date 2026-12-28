const CDN_BASE = 'https://' + 'cdn.changes.tg/gifts/';
const WHEEL_SECTORS = [
  { label: '1', type: 'stars', val: 1, weight: 70, color: '#38bdf8' },
  { label: 'Мишка', type: 'gift', val: 15, weight: 0.9, color: '#4ade80', img: CDN_BASE + 'originals/5170233102089322756/Original.png' },
  { label: '2', type: 'stars', val: 2, weight: 20, color: '#a3e635' },
  { label: 'Plush Pepe', type: 'nft', val: 48000, weight: 0.00000001, color: '#facc15', img: CDN_BASE + 'models/Plush%20Pepe/png/Original.png' },
  { label: 'Magic Potion', type: 'nft', val: 3100, weight: 0.05, color: '#fb923c', img: CDN_BASE + 'models/Magic%20Potion/png/Original.png' },
  { label: 'Сердце', type: 'gift', val: 15, weight: 0.9, color: '#f87171', img: CDN_BASE + 'originals/5170145012310081615/Original.png' },
  { label: '3', type: 'stars', val: 3, weight: 7, color: '#ef4444' },
  { label: 'Lol Pop', type: 'nft', val: 320, weight: 0.349, color: '#e879f9', img: CDN_BASE + 'models/Lol%20Pop/png/Original.png' },
  { label: 'Кольцо', type: 'gift', val: 100, weight: 0.6, color: '#818cf8', img: CDN_BASE + 'originals/5170690322832818290/Original.png' },
  { label: 'Lunar Snake', type: 'nft', val: 850, weight: 0.2, color: '#3b82f6', img: CDN_BASE + 'models/Lunar%20Snake/png/Original.png' }
];

WHEEL_SECTORS.forEach(s => {
  if (s.img) {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => { s._imgObj = im; drawFortuneWheel(); };
    im.src = s.img;
  }
});

let wheelAngle = 0, wheelSpinning = false, wheelCooldownSec = 0, wheelTimerInt = null, wheelSubOk = false;

function drawStarOnCanvas(ctx, cx, cy, r) {
  ctx.save(); ctx.translate(cx, cy); ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 72 - 90) * Math.PI / 180, a2 = (i * 72 - 54) * Math.PI / 180;
    ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * r * 0.48, Math.sin(a2) * r * 0.48);
  }
  ctx.closePath(); ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 2.2;
  ctx.fill(); ctx.stroke(); ctx.restore();
}

function drawFortuneWheel() {
  const c = document.getElementById('fortuneCanvas');
  if (!c) return;
  const ctx = c.getContext('2d'), cx = 155, cy = 165, R = 136;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = '#94a3b8'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R - 8, 0, Math.PI * 2); ctx.fillStyle = '#f59e0b'; ctx.fill();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (R - 14), cy + Math.sin(a) * (R - 14), 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fef9c3'; ctx.fill();
  }
  const slice = (Math.PI * 2) / 10;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(wheelAngle);
  for (let i = 0; i < 10; i++) {
    const s = WHEEL_SECTORS[i], startA = -Math.PI / 2 - slice / 2 + i * slice;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R - 22, startA, startA + slice); ctx.closePath();
    ctx.fillStyle = s.color; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); ctx.rotate(i * slice);
    if (s.type === 'stars') {
      ctx.fillStyle = '#0f172a'; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.label, 0, -(R - 44)); drawStarOnCanvas(ctx, 0, -(R - 64), 10);
    } else if (s._imgObj) {
      ctx.drawImage(s._imgObj, -16, -(R - 36), 32, 32);
    } else {
      ctx.fillStyle = '#0f172a'; ctx.font = '800 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.label, 0, -(R - 54));
    }
    ctx.restore();
  }
  ctx.restore();
  const cGrad = ctx.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, 26);
  cGrad.addColorStop(0, '#ffffff'); cGrad.addColorStop(1, '#cbd5e1');
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fillStyle = cGrad; ctx.fill();
  ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 38); ctx.lineTo(cx - 9, 20); ctx.lineTo(cx, 4); ctx.lineTo(cx + 9, 20); ctx.closePath();
  ctx.fillStyle = '#e2e8f0'; ctx.fill(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.stroke();
}
function openChannelLink() {
  const url = 'https://' + 't.me/skebup_off';
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, '_blank');
}

async function initFortuneWheelView() {
  drawFortuneWheel();
  await checkWheelStatus();
}

async function checkWheelStatus(manual = false) {
  const btn = document.getElementById('wheelSpinBtn'), gate = document.getElementById('wheelSubGate');
  if (manual) showToast('Проверяем подписку на @skebup_off...');
  try {
    const res = await fetch('https://' + 'saletpdeomcsjljzqubp.supabase.co/functions/v1/tg-bot', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'check_channel_sub', tg_id: tgUser.id })
    });
    const j = await res.json();
    wheelSubOk = !!j.subscribed;
    if (manual) showToast(wheelSubOk ? 'Подписка подтверждена!' : 'Подписка не найдена (проверь, что @skebup_bot админ канала)');
  } catch (e) { wheelSubOk = false; if (manual) showToast('Ошибка проверки подписки'); }
  gate.classList.toggle('hidden', wheelSubOk);

  const { data: u } = await sb.from('users').select('last_wheel_spin').eq('tg_id', tgUser.id).maybeSingle();
  wheelCooldownSec = u?.last_wheel_spin ? Math.max(0, Math.ceil(86400 - (Date.now() - new Date(u.last_wheel_spin).getTime()) / 1000)) : 0;

  clearInterval(wheelTimerInt);
  if (wheelCooldownSec > 0) {
    btn.disabled = true;
    const tick = () => {
      if (wheelCooldownSec <= 0) {
        clearInterval(wheelTimerInt); btn.disabled = !wheelSubOk; btn.textContent = 'Крутить бесплатно'; return;
      }
      const h = String(Math.floor(wheelCooldownSec / 3600)).padStart(2, '0');
      const m = String(Math.floor((wheelCooldownSec % 3600) / 60)).padStart(2, '0');
      const s = String(wheelCooldownSec % 60).padStart(2, '0');
      btn.textContent = `Доступно через ${h}:${m}:${s}`;
      wheelCooldownSec--;
    };
    tick(); wheelTimerInt = setInterval(tick, 1000);
  } else {
    btn.disabled = !wheelSubOk;
    btn.textContent = wheelSubOk ? 'Крутить бесплатно' : 'Подпишись на @skebup_off';
  }
}

function pickWheelSector() {
  const tot = WHEEL_SECTORS.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < WHEEL_SECTORS.length; i++) { if (r < WHEEL_SECTORS[i].weight) return i; r -= WHEEL_SECTORS[i].weight; }
  return 0;
}

async function handleWheelSpin() {
  if (wheelSpinning || !wheelSubOk || wheelCooldownSec > 0) return;
  const btn = document.getElementById('wheelSpinBtn'), ban = document.getElementById('wheelResultBanner');
  btn.disabled = true; ban.classList.add('hidden');
  const winIdx = pickWheelSector(), prize = WHEEL_SECTORS[winIdx];
  const fullName = prize.type === 'stars' ? `${prize.val} Stars` : `${prize.label} (${prize.type === 'nft' ? 'NFT' : 'TG'})`;
  const { data, error } = await sb.rpc('spin_daily_wheel', { p_tg_id: tgUser.id, p_prize_name: fullName, p_prize_type: prize.type, p_prize_value: prize.val });
  if (error || data?.error) { showToast(data?.error || 'Попробуй позже'); await checkWheelStatus(); return; }

  wheelSpinning = true;
  const slice = (Math.PI * 2) / 10, targetMod = (Math.PI * 2 - (winIdx * slice) % (Math.PI * 2)) % (Math.PI * 2);
  const delta = Math.PI * 10 + ((targetMod - (wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  const finalA = wheelAngle + delta, t0 = performance.now(), dur = 4200;
  function anim(now) {
    const p = Math.min(1, (now - t0) / dur);
    wheelAngle = finalA - delta * Math.pow(1 - p, 4);
    drawFortuneWheel();
    if (p < 1) requestAnimationFrame(anim);
    else {
      wheelSpinning = false;
      if (data.user) updateUserStatsUI(data.user);
      ban.innerHTML = prize.type === 'stars' ? `Выпало: ${prize.val} ${starImg(14)} на баланс!` : `Выпал приз: ${prize.label} (в инвентарь)!`;
      ban.classList.remove('hidden'); checkWheelStatus();
    }
  }
  requestAnimationFrame(anim);
}
