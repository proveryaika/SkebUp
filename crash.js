let crashCtx = null, crashStars = [], crashParticles = [], crashShockwaves = [], crashTrail = [];
let crashVisualState = 'idle'; // 'idle' | 'flying' | 'boom'
let crashStartTime = 0, rocketX = 52, rocketY = 142, rocketAngle = -0.35;

function initCrashSpace() {
  const c = document.getElementById('crashCanvas');
  if (!c) return;
  crashCtx = c.getContext('2d');
  if (!crashStars.length) {
    for (let i = 0; i < 48; i++) {
      crashStars.push({
        x: Math.random() * 340,
        y: Math.random() * 185,
        r: Math.random() * 1.6 + 0.4,
        sp: Math.random() * 1.4 + 0.4,
        a: Math.random() * 0.7 + 0.3
      });
    }
  }
  if (!window._crashLoopStarted) {
    window._crashLoopStarted = true;
    renderCrashLoop();
  }
}

function setCrashVisual(state) {
  initCrashSpace();
  crashVisualState = state;
  if (state === 'flying') {
    crashStartTime = performance.now();
    crashTrail = [];
    crashParticles = [];
    crashShockwaves = [];
  } else if (state === 'boom') {
    // Взрыв ракеты: ударные волны + 45 огненных осколков и дыма
    crashShockwaves.push({ x: rocketX, y: rocketY, r: 6, alpha: 1 });
    crashShockwaves.push({ x: rocketX, y: rocketY, r: 2, alpha: 0.75 });
    const colors = ['#fef08a', '#f97316', '#ef4444', '#dc2626', '#94a3b8'];
    window._boomFlash = 1; for (let i = 0; i < 65; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 4.5 + 1.2;
      crashParticles.push({
        x: rocketX, y: rocketY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: Math.random() * 4.2 + 1.8,
        color: colors[i % colors.length],
        life: 1
      });
    }
    // Звук взрыва через Web Audio
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ac.createOscillator(), g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(28, ac.currentTime + 0.45);
      g.gain.setValueAtTime(0.25, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.46);
      osc.connect(g); g.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + 0.48);
    } catch (e) {}
  }
}

function drawDetailedRocket(ctx, x, y, angle, thrust) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Реактивное пламя из сопла
  const flameLen = (16 + Math.sin(performance.now() * 0.04) * 5) * thrust;
  const fGrad = ctx.createLinearGradient(-14, 0, -14 - flameLen, 0);
  fGrad.addColorStop(0, '#ffffff');
  fGrad.addColorStop(0.3, '#fde047');
  fGrad.addColorStop(0.7, '#f97316');
  fGrad.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(-12 - flameLen, 0);
  ctx.lineTo(-12, 5);
  ctx.closePath();
  ctx.fillStyle = fGrad;
  ctx.fill();

  // Сопло двигателя
  ctx.fillStyle = '#334155';
  ctx.fillRect(-15, -5, 5, 10);

  // Боковые стабилизаторы (крылья)
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(-11, -7); ctx.lineTo(-18, -14); ctx.lineTo(-3, -7); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, 7); ctx.lineTo(-18, 14); ctx.lineTo(-3, 7); ctx.closePath(); ctx.fill();

  // Основной металлический корпус ракеты
  const bodyGrad = ctx.createLinearGradient(0, -9, 0, 9);
  bodyGrad.addColorStop(0, '#f8fafc');
  bodyGrad.addColorStop(0.55, '#cbd5e1');
  bodyGrad.addColorStop(1, '#64748b');
  ctx.beginPath();
  ctx.moveTo(-11, -8);
  ctx.quadraticCurveTo(6, -8, 16, 0);
  ctx.quadraticCurveTo(6, 8, -11, 8);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Красный носовой обтекатель
  ctx.beginPath();
  ctx.moveTo(10, -5.2);
  ctx.quadraticCurveTo(16, -2.5, 22, 0);
  ctx.quadraticCurveTo(16, 2.5, 10, 5.2);
  ctx.closePath();
  ctx.fillStyle = '#dc2626';
  ctx.fill();

  // Иллюминатор с голубым стеклом и бликом
  ctx.beginPath();
  ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#0ea5e9';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#334155';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(3.2, -1.2, 1.3, 0, Math.PI * 2);
  ctx.fillStyle = '#e0f2fe';
  ctx.fill();

  ctx.restore();
}

function renderCrashLoop() {
  const c = document.getElementById('crashCanvas');
  if (c && crashCtx) {
    const ctx = crashCtx;
    // Космический фон
    const bg = ctx.createLinearGradient(0, 0, 0, 185);
    bg.addColorStop(0, '#070a12');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 340, 185);

    // Движущиеся звезды космоса
    const speedMult = crashVisualState === 'flying' ? 2.4 : 0.35;
    for (const s of crashStars) {
      s.x -= s.sp * speedMult;
      s.y += s.sp * speedMult * 0.25;
      if (s.x < 0) { s.x = 340; s.y = Math.random() * 185; }
      if (s.y > 185) { s.y = 0; s.x = Math.random() * 340; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
      ctx.fill();
    }

    if (crashVisualState === 'idle') {
      rocketX = 56; rocketY = 136; rocketAngle = -0.38;
      drawDetailedRocket(ctx, rocketX, rocketY + Math.sin(performance.now() * 0.004) * 3, rocketAngle, 0.7);
    } else if (crashVisualState === 'flying') {
      const elapsed = (performance.now() - crashStartTime) / 1000;
      const prog = Math.min(1, elapsed / 7);
      const targetX = 56 + prog * 215;
      const targetY = 142 - Math.pow(prog, 0.85) * 95 + Math.sin(elapsed * 5) * 2.5;
      rocketAngle = -0.35 - prog * 0.22;
      rocketX = targetX; rocketY = targetY;

      crashTrail.push({ x: rocketX, y: rocketY });
      if (crashTrail.length > 55) crashTrail.shift();

      // Светящаяся траектория полета
      if (crashTrail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(crashTrail[0].x, crashTrail[0].y);
        for (let i = 1; i < crashTrail.length; i++) ctx.lineTo(crashTrail[i].x, crashTrail[i].y);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawDetailedRocket(ctx, rocketX, rocketY, rocketAngle, 1.35);
    } else if (crashVisualState === 'boom') {
      if (window._boomFlash > 0) {
        ctx.fillStyle = `rgba(251, 146, 60, ${window._boomFlash * 0.35})`;
        ctx.fillRect(0, 0, 340, 185);
        window._boomFlash = Math.max(0, window._boomFlash - 0.08);
      }
      // Ударные волны взрыва
      for (let i = crashShockwaves.length - 1; i >= 0; i--) {
        const sw = crashShockwaves[i];
        sw.r += 3.2; sw.alpha -= 0.035;
        if (sw.alpha <= 0) { crashShockwaves.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(251, 146, 60, ${sw.alpha})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      // Огненные частицы и осколки
      for (let i = crashParticles.length - 1; i >= 0; i--) {
        const p = crashParticles[i];
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.96; p.vy *= 0.96;
        p.life -= 0.025;
        if (p.life <= 0) { crashParticles.splice(i, 1); continue; }
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  requestAnimationFrame(renderCrashLoop);
}
