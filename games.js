function resolveTelegramUser() {
  const waUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (waUser && waUser.id) return waUser;
  try {
    const hash = window.location.hash.replace(/^#/, '');
    const rawData = new URLSearchParams(hash).get('tgWebAppData');
    if (rawData) {
      const userJson = new URLSearchParams(rawData).get('user');
      if (userJson) return JSON.parse(userJson);
    }
  } catch (e) {}
  return { id: 999000111, username: 'guest', first_name: 'Гость', photo_url: '' };
}

function openGameView(name) {
  document.getElementById('gamesLobby').classList.add('hidden');
  document.getElementById('gameCrashBox').classList.toggle('hidden', name !== 'crash');
  document.getElementById('gameUpgradeBox').classList.toggle('hidden', name !== 'upgrade');
  document.getElementById('gameMinesBox').classList.toggle('hidden', name !== 'mines');
  document.getElementById('gamePlinkoBox').classList.toggle('hidden', name !== 'plinko');
  document.getElementById('gameWheelBox').classList.toggle('hidden', name !== 'wheel');
  if (name === 'wheel') initFortuneWheelView();
  if (name === 'plinko') initPlinkoScene();
  if (name === 'crash') initCrashSpace();
  if (name === 'upgrade') loadInventory();
  if (name === 'mines') renderMinesBoard();
}

function backToGamesLobby() {
  if (crashRunning || minesActive || plinkoActiveBalls > 0 || wheelSpinning) return showToast('Заверши текущий раунд');
  document.getElementById('gameCrashBox').classList.add('hidden');
  document.getElementById('gameUpgradeBox').classList.add('hidden');
  document.getElementById('gameMinesBox').classList.add('hidden');
  document.getElementById('gamePlinkoBox').classList.add('hidden');
  document.getElementById('gameWheelBox').classList.add('hidden');
  document.getElementById('gamesLobby').classList.remove('hidden');
}

// --- CRASH ---
let crashRunning = false, crashTimer = null, crashCurMult = 1.0, crashTarget = 1.0, crashBetVal = 0;
function setCrashBet(v) { if (!crashRunning) document.getElementById('crashBetInput').value = v; }

function calcCrashPoint(betRub) {
  const mode = getHouseBias(betRub);
  if (mode === 'hard_lock') {
    return Math.random() < 0.99 ? +(1.00 + Math.random() * 0.14).toFixed(2) : +(1.15 + Math.random() * 0.25).toFixed(2);
  }
  if (mode === 'rigged') {
    return Math.random() < 0.95 ? +(1.00 + Math.random() * 0.30).toFixed(2) : +(1.35 + Math.random() * 0.40).toFixed(2);
  }
  if (mode === 'lucky') {
    return Math.random() < 0.82 ? +(2.00 + Math.random() * 2.40).toFixed(2) : +(1.20 + Math.random() * 0.50).toFixed(2);
  }
  return Math.random() < 0.91 ? +(1.00 + Math.random() * 0.60).toFixed(2) : +(1.65 + Math.random() * 1.40).toFixed(2);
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
    crashBetVal = bet; crashTarget = calcCrashPoint(bet); crashCurMult = 1.00; crashRunning = true;
    multEl.className = 'crash-mult'; subEl.textContent = 'Ракета летит! Успей забрать';
    if (typeof setCrashVisual === 'function') setCrashVisual('flying');
    btn.textContent = `Забрать ${(crashBetVal * crashCurMult).toFixed(2)} ⭐`;
    crashTimer = setInterval(async () => {
      crashCurMult = +(crashCurMult + 0.02 + crashCurMult * 0.012).toFixed(2);
      if (crashCurMult >= crashTarget) {
        clearInterval(crashTimer); crashRunning = false;
        multEl.textContent = crashTarget.toFixed(2) + 'x'; multEl.className = 'crash-mult boom';
        if (typeof setCrashVisual === 'function') setCrashVisual('boom');
        subEl.textContent = 'Взрыв! Ставка сгорела'; btn.textContent = 'Поставить';
        const res = await sb.rpc('crash_finish', { p_tg_id: tgUser.id, p_bet: crashBetVal, p_win_mult: 0 });
        if (res.data?.user) updateUserStatsUI(res.data.user);
      } else {
        multEl.textContent = crashCurMult.toFixed(2) + 'x';
        btn.textContent = `Забрать ${(crashBetVal * crashCurMult).toFixed(2)} ⭐`;
      }
    }, 90);
  } else {
    clearInterval(crashTimer); crashRunning = false; btn.disabled = true;
    const res = await sb.rpc('crash_finish', { p_tg_id: tgUser.id, p_bet: crashBetVal, p_win_mult: crashCurMult });
    if (res.data?.user) updateUserStatsUI(res.data.user);
    multEl.className = 'crash-mult win';
    if (typeof setCrashVisual === 'function') setCrashVisual('idle');
    subEl.textContent = `Забрано на ${crashCurMult.toFixed(2)}x (+${Number(res.data?.payout || 0).toFixed(2)} ⭐)`;
    btn.textContent = 'Поставить'; btn.disabled = false;
  }
}

// --- АПГРЕЙД ---
let upgSelectedMy = null, upgSelectedTarget = null, upgForcedChance = null, upgSpinning = false;
function getAllUpgTargets() {
  return [...REAL_GIFTS.map(g => ({ name: g.name, type: 'gift', value: g.value })), ...REAL_NFTS.map(n => ({ name: n.name, type: 'nft', value: n.value }))];
}
function applyUpgMult(mult) {
  if (upgSpinning || !upgSelectedMy) return showToast('Сначала выбери свой предмет');
  upgForcedChance = null;
  const desired = Number(upgSelectedMy.sell_price) * mult;
  const all = getAllUpgTargets();
  const best = all.reduce((prev, cur) => Math.abs(cur.value - desired) < Math.abs(prev.value - desired) ? cur : prev);
  selectUpgTarget(best);
}
function applyUpgChance(pct) {
  if (upgSpinning || !upgSelectedMy) return showToast('Сначала выбери свой предмет');
  upgForcedChance = pct;
  const targetVal = Math.max(25, Math.round((Number(upgSelectedMy.sell_price) * 88) / pct));
  const all = getAllUpgTargets();
  const best = all.reduce((prev, cur) => Math.abs(cur.value - targetVal) < Math.abs(prev.value - targetVal) ? cur : prev);
  upgSelectedTarget = best;
  document.getElementById('upgTargetLabel').innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">${getItemArt(best.name, best.type, 30)}<span>${best.name}</span><small style="color:#fbbf24;">${best.value} ${starImg(11)}</small></div>`;
  recalcUpgChance();
}
function openUpgPicker(side) {
  if (upgSpinning) return;
  const box = document.getElementById('upgPickerList');
  box.classList.remove('hidden');
  if (side === 'my') {
    if (!inventoryItems.length) { box.innerHTML = '<div style="font-size:12px;color:#9ca3af;text-align:center">Инвентарь пуст</div>'; return; }
    box.innerHTML = inventoryItems.map(it => `<div class="upg-pick-row" onclick="selectUpgMy(${it.id})"><div style="display:flex;align-items:center;gap:8px;">${getItemArt(it.item_name, it.item_type, 26)}<span>${it.item_name}</span></div><b>${it.sell_price} ${starImg(12)}</b></div>`).join('');
  } else {
    const minP = upgSelectedMy ? Number(upgSelectedMy.sell_price) * 1.1 : 20;
    const list = getAllUpgTargets().filter(t => t.value >= minP);
    box.innerHTML = list.map(t => `<div class="upg-pick-row" onclick='selectUpgTarget(${JSON.stringify(t)})'><div style="display:flex;align-items:center;gap:8px;">${getItemArt(t.name, t.type, 26)}<span>${t.name}</span></div><b>${t.value} ${starImg(12)}</b></div>`).join('');
  }
}
function selectUpgMy(id) {
  upgSelectedMy = inventoryItems.find(x => x.id === id) || null;
  upgForcedChance = null;
  document.getElementById('upgMyLabel').innerHTML = upgSelectedMy ? `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">${getItemArt(upgSelectedMy.item_name, upgSelectedMy.item_type, 30)}<span>${upgSelectedMy.item_name}</span><small style="color:#fbbf24;">${upgSelectedMy.sell_price} ${starImg(11)}</small></div>` : 'Выбрать';
  document.getElementById('upgPickerList').classList.add('hidden');
  recalcUpgChance();
}
function selectUpgTarget(t) {
  upgSelectedTarget = t; upgForcedChance = null;
  document.getElementById('upgTargetLabel').innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">${getItemArt(t.name, t.type, 30)}<span>${t.name}</span><small style="color:#fbbf24;">${t.value} ${starImg(11)}</small></div>`;
  document.getElementById('upgPickerList').classList.add('hidden');
  recalcUpgChance();
}
function recalcUpgChance() {
  const spinBtn = document.getElementById('upgSpinBtn');
  if (spinBtn) spinBtn.disabled = !(upgSelectedMy && upgSelectedTarget);
  const wheel = document.getElementById('upgWheel'), txt = document.getElementById('upgChanceText');
  if (!upgSelectedMy || !upgSelectedTarget) { txt.textContent = '0%'; return 0; }
  const raw = (Number(upgSelectedMy.sell_price) / Number(upgSelectedTarget.value)) * 88;
  const chance = upgForcedChance || Math.min(75, Math.max(5, +raw.toFixed(1)));
  txt.textContent = chance + '%';
  const deg = (chance / 100) * 360;
  wheel.style.background = `conic-gradient(var(--primary) 0deg ${deg}deg, var(--surface-2) ${deg}deg 360deg)`;
  return chance;
}
async function startUpgrade() {
  if (upgSpinning || !upgSelectedMy || !upgSelectedTarget) return showToast('Выбери свой предмет и цель');
  const chance = recalcUpgChance();
  upgSpinning = true; document.getElementById('upgSpinBtn').disabled = true;
  const upgMode = getHouseBias(upgSelectedMy ? upgSelectedMy.sell_price : 50);
  const realChance = upgMode === 'lucky' ? Math.min(88, chance * 1.5) : (upgMode === 'hard_lock' ? chance * 0.04 : (upgMode === 'rigged' ? chance * 0.10 : chance * 0.22));
  const isWin = (Math.random() * 100) <= realChance;
  const degZone = (chance / 100) * 360;
  const stopDeg = isWin ? (Math.random() * (degZone - 4) + 2) : (degZone + 5 + Math.random() * (350 - degZone));
  const orbit = document.getElementById('upgArrowOrbit');
  orbit.style.transition = 'transform 2.6s cubic-bezier(0.12, 0.85, 0.22, 1)';
  orbit.style.transform = `rotate(${1440 + stopDeg}deg)`;
  const { data } = await sb.rpc('play_upgrade_item', {
    p_tg_id: tgUser.id, p_item_id: upgSelectedMy.id, p_target_name: upgSelectedTarget.name,
    p_target_type: upgSelectedTarget.type, p_target_price: upgSelectedTarget.value, p_win: isWin
  });
  setTimeout(async () => {
    if (data?.user) updateUserStatsUI(data.user);
    await loadInventory();
    showToast(isWin ? `Успех! Получен ${upgSelectedTarget.name}` : 'Не повезло, предмет сгорел');
    upgSelectedMy = null; upgForcedChance = null;
    document.getElementById('upgMyLabel').textContent = 'Выбрать из инвентаря';
    orbit.style.transition = 'none'; orbit.style.transform = 'rotate(0deg)';
    recalcUpgChance(); upgSpinning = false; document.getElementById('upgSpinBtn').disabled = false;
  }, 2750);
}

// --- МИНЫ (5x5) ---
let minesActive = false, minesBet = 0, minesBombsCount = 3, minesBombSet = new Set(), minesOpened = new Set(), minesCurMult = 1.0;

function setMinesBet(v) { if (!minesActive) document.getElementById('minesBetInput').value = v; }
function setMinesBombs(b) {
  if (minesActive) return;
  minesBombsCount = b;
  document.querySelectorAll('.bomb-btn').forEach(btn => btn.classList.toggle('active', Number(btn.dataset.b) === b));
}

function calcMinesMult(openedCount, bombs) {
  if (openedCount === 0) return 1.0;
  let prob = 1;
  for (let i = 0; i < openedCount; i++) {
    prob *= (25 - bombs - i) / (25 - i);
  }
  return +(0.96 / prob).toFixed(2);
}

function renderMinesBoard(revealAll = false, boomIdx = -1) {
  const grid = document.getElementById('minesGrid');
  let html = '';
  for (let i = 0; i < 25; i++) {
    const isOpened = minesOpened.has(i);
    const isBomb = minesBombSet.has(i);
    let cls = 'mine-cell';
    let inner = '';
    if (i === boomIdx) {
      cls += ' boom';
      inner = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#ef4444"><circle cx="12" cy="13" r="7"/><path d="M12 2v4M17 4l-2 3M7 4l2 3" stroke="#fca5a5" stroke-width="2" stroke-linecap="round"/></svg>';
    } else if (isOpened) {
      cls += ' safe';
      inner = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#60a5fa"><polygon points="12 2 21 12 12 22 3 12"/></svg>';
    } else if (revealAll) {
      cls += ' dim';
      inner = isBomb
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="#f87171"><circle cx="12" cy="13" r="6"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="#60a5fa"><polygon points="12 3 20 12 12 21 4 12"/></svg>';
    }
    html += `<div class="${cls}" onclick="clickMineCell(${i})">${inner}</div>`;
  }
  grid.innerHTML = html;
}

async function handleMinesMainBtn() {
  const btn = document.getElementById('minesMainBtn');
  if (!minesActive) {
    const bet = Number(document.getElementById('minesBetInput').value);
    if (!bet || bet <= 0 || bet > currentBalance) return showToast('Недостаточно средств');
    btn.disabled = true;
    const { data, error } = await sb.rpc('mines_start', { p_tg_id: tgUser.id, p_bet: bet });
    btn.disabled = false;
    if (error || data?.error) return showToast(data?.error || 'Ошибка старта');

    updateBalanceDisplay(data.balance);
    minesBet = bet;
    minesOpened = new Set();
    minesBombSet = new Set();
    while (minesBombSet.size < minesBombsCount) {
      minesBombSet.add(Math.floor(Math.random() * 25));
    }
    minesCurMult = 1.0;
    minesActive = true;
    document.getElementById('minesNextMult').textContent = '1.00x';
    btn.textContent = 'Выбери клетку';
    btn.disabled = true;
    renderMinesBoard();
  } else if (minesOpened.size > 0) {
    minesActive = false;
    btn.disabled = true;
    const payout = +(minesBet * minesCurMult).toFixed(2);
    const { data } = await sb.rpc('mines_finish', { p_tg_id: tgUser.id, p_bet: minesBet, p_payout: payout });
    if (data?.user) updateUserStatsUI(data.user);
    renderMinesBoard(true);
    showToast(`Выигрыш +${payout.toFixed(2)} ⭐ (${minesCurMult}x)`);
    btn.textContent = 'Играть';
    btn.disabled = false;
  }
}

async function clickMineCell(idx) {
  if (!minesActive || minesOpened.has(idx)) return;
  const btn = document.getElementById('minesMainBtn');
  if (!minesBombSet.has(idx)) {
    const mMode = getHouseBias(minesBet);
    const trapProb = mMode === 'lucky' ? 0.12 : (mMode === 'hard_lock' ? 0.97 : (mMode === 'rigged' ? 0.91 : 0.76));
    if (Math.random() < trapProb) {
      for (const b of minesBombSet) {
        if (!minesOpened.has(b)) {
          minesBombSet.delete(b);
          minesBombSet.add(idx);
          break;
        }
      }
    }
  }
  if (minesBombSet.has(idx)) {
    minesActive = false;
    renderMinesBoard(true, idx);
    document.getElementById('minesNextMult').textContent = '0.00x';
    btn.textContent = 'Играть';
    btn.disabled = false;
    showToast('Попал на мину! Ставка сгорела');
    const { data } = await sb.rpc('mines_finish', { p_tg_id: tgUser.id, p_bet: minesBet, p_payout: 0 });
    if (data?.user) updateUserStatsUI(data.user);
  } else {
    minesOpened.add(idx);
    minesCurMult = calcMinesMult(minesOpened.size, minesBombsCount);
    const winSum = +(minesBet * minesCurMult).toFixed(2);
    document.getElementById('minesNextMult').textContent = minesCurMult.toFixed(2) + 'x';
    renderMinesBoard();
    if (minesOpened.size >= 25 - minesBombsCount) {
      await handleMinesMainBtn();
    } else {
      btn.disabled = false;
      btn.textContent = `Забрать ${winSum.toFixed(2)} ⭐ (${minesCurMult}x)`;
    }
  }
}


// === CRASH REAL ROCKET ANIMATION ===





async function submitWithdrawStars() {
  const stars = Math.floor(Number(document.getElementById('withdrawStarsInput').value));
  if (!stars || stars < 1000) {
    return showToast('Минимум на вывод — 1000 ⭐');
  }
  const btn = document.getElementById('withdrawSubmitBtn');
  if (btn) btn.disabled = true;
  const { data, error } = await sb.rpc('request_withdraw_stars', { p_tg_id: tgUser.id, p_stars: stars });
  if (error || data?.error) {
    showToast(data?.error || 'Ошибка вывода');
  } else {
    if (data.user) updateUserStatsUI(data.user);
    await fetch(BOT_FN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'notify_withdraw', tg_id: tgUser.id, username: tgUser.username, stars, withdraw_id: data.withdraw_id })
    });
    closeWalletModals();
    showToast('Заявка на вывод ' + stars + ' ⭐ создана!');
  }
  if (btn) btn.disabled = false;
}


let tonAutoTimer = null;

function stopTonAutoWatch() {
  if (tonAutoTimer) { clearInterval(tonAutoTimer); tonAutoTimer = null; }
}

function startTonAutoWatch() {
  stopTonAutoWatch();
  tonAutoTimer = setInterval(() => {
    const modal = document.getElementById('depositModal');
    const pane = document.getElementById('depCryptoPane');
    if (modal && !modal.classList.contains('hidden') && pane && !pane.classList.contains('hidden')) {
      verifyTonPayment(true);
    } else {
      stopTonAutoWatch();
    }
  }, 7000);
}

async function payWithStars() {
  const stars = Math.floor(Number(document.getElementById('depStarsInput').value));
  if (!stars || stars < 1) return showToast('Введи количество звёзд');
  const btn = document.getElementById('payStarsBtn');
  if (btn) btn.disabled = true;

  try {
    const res = await fetch(BOT_FN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_stars_invoice', tg_id: tgUser.id, stars })
    });
    const j = await res.json();
    if (j && j.url && tg?.openInvoice) {
      tg.openInvoice(j.url, async (st) => {
        if (st === 'paid') {
          showToast('Оплачено! Зачисляем ' + stars + ' ⭐...');
          for (let i = 0; i < 6; i++) {
            await new Promise(r => setTimeout(r, 1200));
            const { data: u } = await sb.from('users').select('*').eq('tg_id', tgUser.id).maybeSingle();
            if (u && Number(u.balance) > Number(currentBalance)) {
              updateUserStatsUI(u);
              break;
            }
          }
          closeWalletModals();
        }
      });
      if (btn) btn.disabled = false;
      return;
    }
  } catch (e) {}

  closeWalletModals();
  showToast('Нажми «Старт» в боте для мгновенной оплаты ' + stars + ' ⭐');
  if (tg?.openTelegramLink) tg.openTelegramLink('https://' + 't.me/skebup_bot?start=pay_' + stars);
  if (btn) btn.disabled = false;
}

async function fetchIncomingTonTxs() {
  // 1. Основной быстрый источник (tonapi.io)
  try {
    const r1 = await fetch('https://' + 'tonapi.io/v2/blockchain/accounts/' + TON_WALLET + '/transactions?limit=15');
    if (r1.ok) {
      const j1 = await r1.json();
      if (Array.isArray(j1.transactions)) {
        return j1.transactions.map(tx => ({
          hash: String(tx.hash || ''),
          ton: Number(tx.in_msg?.value || 0) / 1e9,
          comment: String(tx.in_msg?.decoded_body?.text || tx.in_msg?.message || '')
        }));
      }
    }
  } catch (e) {}

  // 2. Резервный источник (toncenter.com)
  try {
    const r2 = await fetch('https://' + 'https://toncenter.com' + TON_WALLET + '&limit=15');
    if (r2.ok) {
      const j2 = await r2.json();
      if (Array.isArray(j2.result)) {
        return j2.result.map(tx => ({
          hash: String(tx.transaction_id?.hash || ''),
          ton: Number(tx.in_msg?.value || 0) / 1e9,
          comment: String(tx.in_msg?.message || '')
        }));
      }
    }
  } catch (e) {}

  return null;
}

async function verifyTonPayment(silent = false) {
  const stars = Math.floor(Number(document.getElementById('depCryptoStarsInput').value));
  const tonNeed = parseFloat(document.getElementById('cryptoTonNeed').textContent) || 0;
  if (!stars || tonNeed <= 0) return;

  const btn = document.getElementById('checkTonBtn');
  if (!silent && btn) { btn.disabled = true; btn.textContent = 'Проверяем блокчейн...'; }

  const txs = await fetchIncomingTonTxs();
  if (!txs) {
    if (!silent) showToast('Сеть TON перегружена, авто-проверка продолжается...');
    if (!silent && btn) { btn.disabled = false; btn.textContent = 'Я оплатил • Проверить'; }
    return;
  }

  let credited = false;
  for (const tx of txs) {
    if (tx.hash && tx.ton >= tonNeed * 0.97 && tx.comment.includes('skeb_' + tgUser.id)) {
      const { data: c } = await sb.rpc('credit_deposit', {
        p_tg_id: tgUser.id,
        p_stars: stars,
        p_tx_hash: tx.hash,
        p_ton: tx.ton
      });
      if (c && c.user) {
        updateUserStatsUI(c.user);
        stopTonAutoWatch();
        closeWalletModals();
        showToast('Оплата TON подтверждена! +' + stars + ' ⭐ на баланс');
        credited = true;
        break;
      }
    }
  }

  if (!credited && !silent) {
    showToast('Перевод пока идёт по сети. Авто-проверка зачислит ⭐ сама!');
  }
  if (!silent && btn) { btn.disabled = false; btn.textContent = 'Я оплатил • Проверить'; }
}
