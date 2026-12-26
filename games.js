// Точное определение аккаунта Telegram (и из WebApp, и из URL hash)
function resolveTelegramUser() {
  const waUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (waUser && waUser.id) return waUser;
  try {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const rawData = params.get('tgWebAppData');
    if (rawData) {
      const inner = new URLSearchParams(rawData);
      const userJson = inner.get('user');
      if (userJson) return JSON.parse(userJson);
    }
  } catch (e) {}
  return { id: 999000111, username: 'guest', first_name: 'Гость', photo_url: '' };
}

function switchGameSub(sub) {
  document.getElementById('gTabCrash').classList.toggle('active', sub === 'crash');
  document.getElementById('gTabUpgrade').classList.toggle('active', sub === 'upgrade');
  document.getElementById('gameCrashBox').classList.toggle('hidden', sub !== 'crash');
  document.getElementById('gameUpgradeBox').classList.toggle('hidden', sub !== 'upgrade');
  if (sub === 'upgrade') loadInventory();
}

// --- CRASH ---
let crashRunning = false, crashTimer = null, crashCurMult = 1.0, crashTarget = 1.0, crashBetVal = 0;

function setCrashBet(v) { if (!crashRunning) document.getElementById('crashBetInput').value = v; }

// Математика Crash по твоим шансам (1 звезда ≈ 1.5 ₽: >50 звезд = >75₽, 11-50 = 16-75₽, 1-10 = 1-15₽)
function calcCrashPoint(betRub) {
  // 80% случаев: взрыв в диапазоне 1.00x - 1.80x
  if (Math.random() < 0.80) {
    return +(1.00 + Math.random() * 0.80).toFixed(2);
  }
  // Остальные 20% зависят от суммы ставки:
  if (betRub > 75) {
    // Больше 50 звезд -> чаще всего x1.3 - x1.8
    return +(1.30 + Math.random() * 0.50).toFixed(2);
  } else if (betRub > 15) {
    // Меньше 50 звезд (11-50) -> чаще всего x2.0 - x2.1
    return +(2.00 + Math.random() * 0.10).toFixed(2);
  } else {
    // 1-10 звезд (1-15 ₽) -> чаще всего x3.5 - x5.3
    return +(3.50 + Math.random() * 1.80).toFixed(2);
  }
}

async function handleCrashAction() {
  const btn = document.getElementById('crashActionBtn');
  const multEl = document.getElementById('crashMult');
  const subEl = document.getElementById('crashStateText');

  if (!crashRunning) {
    const bet = Number(document.getElementById('crashBetInput').value);
    if (!bet || bet <= 0 || bet > currentBalance) return showToast('Недостаточно средств');
    btn.disabled = true;
    const { data, error } = await sb.rpc('crash_start', { p_tg_id: tgUser.id, p_bet: bet });
    btn.disabled = false;
    if (error || data?.error) return showToast(data?.error || 'Ошибка старта');

    updateBalanceDisplay(data.balance);
    crashBetVal = bet;
    crashTarget = calcCrashPoint(bet);
    crashCurMult = 1.00;
    crashRunning = true;
    multEl.className = 'crash-mult';
    subEl.textContent = 'Ракета летит! Успей забрать';
    btn.textContent = `Забрать ${(crashBetVal * crashCurMult).toFixed(2)} ₽`;

    crashTimer = setInterval(async () => {
      crashCurMult = +(crashCurMult + 0.02 + crashCurMult * 0.012).toFixed(2);
      if (crashCurMult >= crashTarget) {
        clearInterval(crashTimer);
        crashRunning = false;
        multEl.textContent = crashTarget.toFixed(2) + 'x';
        multEl.className = 'crash-mult boom';
        subEl.textContent = 'Взрыв! Ставка сгорела';
        btn.textContent = 'Поставить';
        const res = await sb.rpc('crash_finish', { p_tg_id: tgUser.id, p_bet: crashBetVal, p_win_mult: 0 });
        if (res.data?.user) updateUserStatsUI(res.data.user);
      } else {
        multEl.textContent = crashCurMult.toFixed(2) + 'x';
        btn.textContent = `Забрать ${(crashBetVal * crashCurMult).toFixed(2)} ₽`;
      }
    }, 90);
  } else {
    clearInterval(crashTimer);
    crashRunning = false;
    btn.disabled = true;
    const winM = crashCurMult;
    const res = await sb.rpc('crash_finish', { p_tg_id: tgUser.id, p_bet: crashBetVal, p_win_mult: winM });
    if (res.data?.user) updateUserStatsUI(res.data.user);
    multEl.className = 'crash-mult win';
    subEl.textContent = `Забрано на ${winM.toFixed(2)}x (+${Number(res.data?.payout || 0).toFixed(2)} ₽)`;
    btn.textContent = 'Поставить';
    btn.disabled = false;
  }
}

// --- АПГРЕЙД ---
let upgSelectedMy = null, upgSelectedTarget = null, upgSpinning = false;

function openUpgPicker(side) {
  if (upgSpinning) return;
  const box = document.getElementById('upgPickerList');
  box.classList.remove('hidden');
  if (side === 'my') {
    if (!inventoryItems.length) { box.innerHTML = '<div style="font-size:12px;color:#9ca3af;text-align:center">Инвентарь пуст</div>'; return; }
    box.innerHTML = inventoryItems.map(it => `<div class="upg-pick-row" onclick="selectUpgMy(${it.id})"><span>${it.item_name}</span><b>${it.sell_price} ₽</b></div>`).join('');
  } else {
    const allTargets = [...REAL_GIFTS.map(g => ({ name: g.name, type: 'gift', value: g.value })), ...REAL_NFTS.map(n => ({ name: n.name, type: 'nft', value: n.value }))];
    const minP = upgSelectedMy ? Number(upgSelectedMy.sell_price) * 1.15 : 20;
    const list = allTargets.filter(t => t.value >= minP);
    box.innerHTML = list.map((t, i) => `<div class="upg-pick-row" onclick='selectUpgTarget(${JSON.stringify(t)})'><span>${t.name}</span><b>${t.value} ₽</b></div>`).join('');
  }
}

function selectUpgMy(id) {
  upgSelectedMy = inventoryItems.find(x => x.id === id) || null;
  document.getElementById('upgMyLabel').textContent = upgSelectedMy ? `${upgSelectedMy.item_name} (${upgSelectedMy.sell_price} ₽)` : 'Выбрать';
  document.getElementById('upgPickerList').classList.add('hidden');
  recalcUpgChance();
}

function selectUpgTarget(t) {
  upgSelectedTarget = t;
  document.getElementById('upgTargetLabel').textContent = `${t.name} (${t.value} ₽)`;
  document.getElementById('upgPickerList').classList.add('hidden');
  recalcUpgChance();
}

function recalcUpgChance() {
  const wheel = document.getElementById('upgWheel');
  const txt = document.getElementById('upgChanceText');
  if (!upgSelectedMy || !upgSelectedTarget) { txt.textContent = '0%'; return 0; }
  const chance = Math.min(75, Math.max(5, +((Number(upgSelectedMy.sell_price) / Number(upgSelectedTarget.value)) * 88).toFixed(1)));
  txt.textContent = chance + '%';
  const deg = (chance / 100) * 360;
  wheel.style.background = `conic-gradient(var(--primary) 0deg ${deg}deg, var(--surface-2) ${deg}deg 360deg)`;
  return chance;
}

async function startUpgrade() {
  if (upgSpinning || !upgSelectedMy || !upgSelectedTarget) return showToast('Выбери свой предмет и цель');
  const chance = recalcUpgChance();
  upgSpinning = true;
  document.getElementById('upgSpinBtn').disabled = true;

  const roll = Math.random() * 100;
  const isWin = roll <= chance;
  const degZone = (chance / 100) * 360;
  const stopDeg = isWin ? (Math.random() * (degZone - 4) + 2) : (degZone + 5 + Math.random() * (350 - degZone));
  const finalRot = 1440 + (360 - stopDeg);

  const wheel = document.getElementById('upgWheel');
  wheel.style.transition = 'transform 2.6s cubic-bezier(0.12, 0.85, 0.22, 1)';
  wheel.style.transform = `rotate(${finalRot}deg)`;

  const { data } = await sb.rpc('play_upgrade_item', {
    p_tg_id: tgUser.id, p_item_id: upgSelectedMy.id, p_target_name: upgSelectedTarget.name,
    p_target_type: upgSelectedTarget.type, p_target_price: upgSelectedTarget.value, p_win: isWin
  });

  setTimeout(async () => {
    if (data?.user) updateUserStatsUI(data.user);
    await loadInventory();
    showToast(isWin ? `Успех! Получен ${upgSelectedTarget.name}` : 'Не повезло, предмет сгорел');
    upgSelectedMy = null;
    document.getElementById('upgMyLabel').textContent = 'Выбрать из инвентаря';
    wheel.style.transition = 'none';
    wheel.style.transform = 'rotate(0deg)';
    recalcUpgChance();
    upgSpinning = false;
    document.getElementById('upgSpinBtn').disabled = false;
  }, 2750);
}
