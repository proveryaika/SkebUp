
function getHouseBias(betAmount) {
  const bal = Number(currentBalance || 0);
  const bet = Number(betAmount || 0);
  if (bal >= 700) return 'hard_lock';
  const isAllIn = (bal >= 150 && bet >= bal * 0.85) || (bal >= 200 && bet >= bal * 0.45);
  if (isAllIn) return 'rigged';
  if (bal >= 50 && bal <= 170 && bet <= bal * 0.40) return 'lucky';
  return 'normal';
}

const SUPABASE_URL = 'https://saletpdeomcsjljzqubp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Hwa6x8v15mc58nxzc0Kttg_pH_NXZ8A';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }

const rawUser = resolveTelegramUser();
const tgUser = rawUser ? {
  id: rawUser.id, username: rawUser.username || '',
  first_name: rawUser.first_name || 'Игрок', photo_url: rawUser.photo_url || ''
} : { id: 999000111, username: 'guest', first_name: 'Гость', photo_url: '' };

let currentBalance = 0;
let inventoryItems = [];
let currentInvCategory = 'gift';
let activeCase = null;
let caseMult = 1;
let turboMode = false;
let isSpinning = false;

function renderCaseArt(idx, hasNft) {
  const pals = [['#2563eb','#1e3a8a'],['#059669','#064e3b'],['#7c3aed','#4c1d95'],['#d97706','#78350f'],['#dc2626','#7f1d1d'],['#0891b2','#164e63']];
  const [c1, c2] = pals[idx % pals.length];
  const badge = hasNft ? '#fbbf24' : '#93c5fd';
  return `<svg width="64" height="54" viewBox="0 0 64 54" fill="none"><rect x="6" y="14" width="52" height="34" rx="8" fill="${c2}" stroke="${c1}" stroke-width="2"/><path d="M6 22C6 17.5 9.5 14 14 14H50C54.5 14 58 17.5 58 22V26H6V22Z" fill="${c1}"/><rect x="25" y="21" width="14" height="10" rx="3" fill="#0f1115" stroke="${badge}" stroke-width="1.8"/><circle cx="32" cy="26" r="2" fill="${badge}"/><path d="M22 14V10C22 8.3 23.3 7 25 7H39C40.7 7 42 8.3 42 10V14" stroke="${c1}" stroke-width="2.2"/></svg>`;
}

function renderItemSvg(key, size = 26) {
  if (key === 'stars') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#fbbf24"><path d="M12 2l2.9 6.3 6.9.9-5 4.8 1.2 6.8L12 17.6 6 20.8l1.2-6.8-5-4.8 6.9-.9L12 2z"/></svg>`;
  if (key === 'nft') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><circle cx="12" cy="12" r="3" fill="#fbbf24"/></svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-3-5-3-5 0s5 0 5 0zm0 0c2-3 5-3 5 0s-5 0-5 0z"/></svg>`;
}

const REAL_GIFTS = [
  { name: 'Сердце TG', value: 15 }, { name: 'Мишка TG', value: 15 },
  { name: 'Подарок TG', value: 25 }, { name: 'Роза TG', value: 25 },
  { name: 'Торт TG', value: 50 }, { name: 'Букет TG', value: 50 },
  { name: 'Ракета TG', value: 50 }, { name: 'Кубок TG', value: 100 },
  { name: 'Кольцо TG', value: 100 }, { name: 'Алмаз TG', value: 100 }
];

const REAL_NFTS = [
  { name: 'Lol Pop NFT', value: 320 }, { name: 'Homemade Cake NFT', value: 410 },
  { name: 'Cookie Heart NFT', value: 480 }, { name: 'B-Day Candle NFT', value: 550 },
  { name: 'Desk Calendar NFT', value: 690 }, { name: 'Lunar Snake NFT', value: 850 },
  { name: 'Star Notepad NFT', value: 1150 }, { name: 'Skull Flower NFT', value: 1650 },
  { name: 'Vintage Cigar NFT', value: 2400 }, { name: 'Magic Potion NFT', value: 3100 },
  { name: 'Signet Ring NFT', value: 4200 }, { name: 'Swiss Watch NFT', value: 5800 },
  { name: 'Astral Shard NFT', value: 7900 }, { name: 'Precious Peach NFT', value: 11500 },
  { name: 'Durov Cap NFT', value: 19500 }, { name: 'Plush Pepe NFT', value: 48000 }
];

const CASE_PRICES = [
  15,22,29,39,49,59,69,79,89,99,115,129,145,159,179,199,219,249,
  290,330,370,420,470,520,590,650,720,790,880,990,1100,1250,1390,1550,
  1720,1890,2100,2350,2600,2890,3190,3490,3850,4200,4590,4990,5400,5850,6300,6777
];

const CASE_NAMES = [
  'Старт','Искра','Монета','Новичок','Медный','Бронзовый','Спутник','Компас','Фонарь','Базовый',
  'Кварц','Янтарь','Лазурит','Топаз','Агат','Гранит','Базальт','Хрусталь','Серебро','Неон',
  'Вектор','Импульс','Разряд','Поток','Турбо','Форсаж','Магнит','Спектр','Золото','Платина',
  'Титан','Изумруд','Сапфир','Рубин','Алмаз','Корона','Монарх','Титан+','Олимп','Атлант',
  'Фантом','Мираж','Зенит','Апекс','Синдикат','Магнат','Империя','Легенда','Абсолют','SkebUp Elite'
];

const CASES_DATA = CASE_PRICES.map((price, idx) => {
  const hasNft = idx >= 18;
  const s1 = Math.max(2, Math.round(price * 0.15));
  const s2 = Math.max(4, Math.round(price * 0.30));
  const s3 = Math.max(6, Math.round(price * 0.48));
  const cheapGifts = REAL_GIFTS.filter(g => g.value < price * 0.85);
  const gLow = cheapGifts[idx % cheapGifts.length] || REAL_GIFTS[0];
  const gMid = cheapGifts[(idx + 2) % cheapGifts.length] || REAL_GIFTS[1];
  const gHigh = REAL_GIFTS.find(g => g.value > price) || REAL_GIFTS[REAL_GIFTS.length - 1];
  const drops = [
    { name: `${s1} Stars`, type: 'stars', icon: 'stars', value: s1, weight: 46 },
    { name: `${s2} Stars`, type: 'stars', icon: 'stars', value: s2, weight: 28 },
    { name: gLow.name, type: 'gift', icon: 'gift', value: gLow.value, weight: 12 },
    { name: `${s3} Stars`, type: 'stars', icon: 'stars', value: s3, weight: 7 }
  ];
  if (!hasNft) {
    drops.push({ name: gMid.name, type: 'gift', icon: 'gift', value: gMid.value, weight: 4.5 });
    drops.push({ name: gHigh.name, type: 'gift', icon: 'gift', value: gHigh.value, weight: 2.5 });
  } else {
    const validNfts = REAL_NFTS.filter(n => n.value >= price * 1.1 && n.value <= price * 9);
    const n1 = validNfts[idx % validNfts.length] || REAL_NFTS[0];
    const n2 = validNfts[(idx + 3) % validNfts.length] || REAL_NFTS[REAL_NFTS.length - 1];
    drops.push({ name: n1.name, type: 'nft', icon: 'nft', value: n1.value, weight: 5.2 });
    drops.push({ name: n2.name, type: 'nft', icon: 'nft', value: n2.value, weight: 1.8 });
  }
  return { id: idx + 1, idx, title: `Кейс #${idx + 1} • ${CASE_NAMES[idx]}`, price, hasNft, drops };
});
function showToast(m) {
  const t = document.getElementById('toast');
  t.textContent = m; t.classList.remove('hidden');
  clearTimeout(window._tt); window._tt = setTimeout(() => t.classList.add('hidden'), 2400);
}
function updateBalanceDisplay(b) {
  currentBalance = Number(b) || 0;
  document.getElementById('balance').textContent = currentBalance.toFixed(2);
}
function updateUserStatsUI(u) {
  updateBalanceDisplay(u.balance);
  document.getElementById('statDeposited').innerHTML = (Number(u.total_deposited) || 0).toFixed(2) + ' ' + starImg(13);
  document.getElementById('statWithdrawn').innerHTML = (Number(u.total_withdrawn) || 0).toFixed(2) + ' ' + starImg(13);
  document.getElementById('statLost').innerHTML = (Number(u.total_lost) || 0).toFixed(2) + ' ' + starImg(13);
  document.getElementById('statCases').innerHTML = (Number(u.total_cases_spent) || 0).toFixed(2) + ' ' + starImg(13);
}
function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(e => e.classList.remove('active'));
  document.getElementById('tab-' + tab)?.classList.add('active');
  if (tab === 'rating' && typeof loadRating === 'function') loadRating();
  const nt = tab === 'inventory' ? 'profile' : tab;
  document.querySelector(`.nav-item[data-tab="${nt}"]`)?.classList.add('active');
  document.getElementById('mainTopbar').classList.toggle('hidden', !(tab === 'home' || tab === 'games'));
}
function renderCasesGrid() {
  document.getElementById('casesGrid').innerHTML = CASES_DATA.map(c => `
    <div class="case-card" onclick="openCaseModal(${c.id})">
      <span class="case-tier-tag ${c.hasNft ? 'nft-tier' : ''}">${c.hasNft ? 'STARS + NFT' : 'STARS + ПОДАРКИ'}</span>
      <div class="case-art" style="width:96px;height:78px;">${renderOpen3DCase(c)}</div>
      <div class="case-title">${c.title}</div>
      <div class="case-price-pill">${c.price} ${starImg(13)}</div>
    </div>`).join('');
}
function setCaseMult(m) {
  if (isSpinning) return;
  caseMult = m;
  document.querySelectorAll('.mult-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.m) === m));
  document.getElementById('spinCountLabel').textContent = m;
  if (activeCase) document.getElementById('modalCasePrice').textContent = (activeCase.price * m);
  buildMultiRoulettes(activeCase.drops, []);
}
function toggleTurbo() {
  turboMode = !turboMode;
  document.getElementById('turboBtn').classList.toggle('active', turboMode);
}
function buildMultiRoulettes(drops, wonList) {
  const cont = document.getElementById('roulettesContainer');
  let html = '';
  for (let r = 0; r < caseMult; r++) {
    const winItem = wonList[r] || null;
    let itemsHtml = '';
    for (let i = 0; i < 36; i++) {
      const it = (i === 28 && winItem) ? winItem : drops[Math.floor(Math.random() * drops.length)];
      itemsHtml += `<div class="r-item ${it.type === 'nft' ? 'nft' : ''}">${getItemArt(it.name, it.type, 38)}<small>${it.name}</small></div>`;
    }
    html += `<div class="roulette-box"><div class="roulette-pointer"></div><div class="roulette-track" id="rTrack_${r}">${itemsHtml}</div></div>`;
  }
  cont.innerHTML = html;
}
function openCaseModal(id) {
  if (isSpinning) return;
  activeCase = CASES_DATA.find(c => c.id === id);
  if (!activeCase) return;
  document.getElementById('modalCaseTitle').textContent = activeCase.title;
  document.getElementById('modalCaseSubtitle').textContent = activeCase.hasNft ? 'Stars, подарки TG и NFT' : 'Только Stars и подарки TG';
  document.getElementById('spinCountLabel').textContent = caseMult;
  document.getElementById('modalCasePrice').textContent = activeCase.price * caseMult;
  document.getElementById('dropResultBanner').classList.add('hidden');
  document.getElementById('spinCaseBtn').disabled = false;
  buildMultiRoulettes(activeCase.drops, []);
  document.getElementById('modalDropsList').innerHTML = activeCase.drops.map(d =>
    `<div class="drop-chip ${d.type === 'nft' ? 'nft' : ''}">${getItemArt(d.name, d.type, 44)}<span class="d-name">${d.name}</span><span class="d-val">${d.value} ${starImg(11)}</span></div>`
  ).join('');
  document.getElementById('caseModal').classList.remove('hidden');
}
function closeCaseModal() { if (!isSpinning) document.getElementById('caseModal').classList.add('hidden'); }
function pickOneDrop(drops) {
  const price = (typeof currentCase !== 'undefined' && currentCase) ? Number(currentCase.price) : 50;
  const cost = price * (typeof currentMult !== 'undefined' ? currentMult : 1);
  const mode = getHouseBias(cost);

  const cheap = drops.filter(d => d.value < price);
  const smallWin = drops.filter(d => d.value >= price && d.value < price * 1.75);
  const bigWin = drops.filter(d => d.value >= price * 1.75);

  const r = Math.random();
  let pool = cheap.length ? cheap : drops;

  if (mode === 'hard_lock' || mode === 'rigged') {
    pool = cheap.length ? cheap : drops;
  } else {
    if (r < 0.0165 && bigWin.length) pool = bigWin;
    else if (r < 0.088 && smallWin.length) pool = smallWin;
  }

  const total = pool.reduce((s, d) => s + (Number(d.chance) || 1), 0);
  let rnd = Math.random() * total;
  for (const d of pool) {
    const w = Number(d.chance) || 1;
    if (rnd < w) return d;
    rnd -= w;
  }
  return pool[0];
}
async function spinCurrentCase() {
  if (!activeCase || isSpinning) return;
  const totalCost = activeCase.price * caseMult;
  if (currentBalance < totalCost) return showToast('Недостаточно средств');
  isSpinning = true;
  const btn = document.getElementById('spinCaseBtn');
  const ban = document.getElementById('dropResultBanner');
  btn.disabled = true; ban.classList.add('hidden');
  const wonList = [];
  for (let i = 0; i < caseMult; i++) wonList.push(pickOneDrop(activeCase.drops));
  buildMultiRoulettes(activeCase.drops, wonList);
  const { data, error } = await sb.rpc('open_cases_batch', { p_tg_id: tgUser.id, p_total_cost: totalCost, p_drops: wonList });
  if (error || data?.error) { showToast(data?.error || 'Ошибка'); isSpinning = false; btn.disabled = false; return; }
  const spinSec = turboMode ? 1.1 : 3.3;
  requestAnimationFrame(() => {
    for (let r = 0; r < caseMult; r++) {
      const tr = document.getElementById(`rTrack_${r}`);
      if (tr) { tr.style.transition = `transform ${spinSec}s cubic-bezier(0.12, 0.85, 0.22, 1)`; tr.style.transform = `translateX(-${28 * 78 + 36}px)`; }
    }
  });
  setTimeout(() => {
    updateBalanceDisplay(data.balance);
    if (data.total_cases_spent !== undefined) document.getElementById('statCases').innerHTML = Number(data.total_cases_spent).toFixed(2) + ' ' + starImg(13);
    const sum = wonList.reduce((s, x) => s + x.value, 0);
    ban.innerHTML = `Выпало (${caseMult} шт.) на сумму ${sum} ${starImg(14)}`;
    ban.classList.remove('hidden');
    isSpinning = false; btn.disabled = false;
  }, spinSec * 1000 + 120);
}
async function openInventory() { switchTab('inventory'); await loadInventory(); }
function setInvCategory(c) {
  currentInvCategory = c;
  document.getElementById('catGiftBtn').classList.toggle('active', c === 'gift');
  document.getElementById('catNftBtn').classList.toggle('active', c === 'nft');
  renderInventory();
}
async function loadInventory() {
  const { data } = await sb.from('inventory').select('*').eq('tg_id', tgUser.id).order('id', { ascending: false });
  inventoryItems = data || []; renderInventory();
}
function renderInventory() {
  const nfts = inventoryItems.filter(i => i.item_type === 'nft');
  const sellAllBtn = document.getElementById('sellAllNftsBtn');
  if (currentInvCategory === 'nft' && nfts.length >= 2) {
    document.getElementById('sellAllSum').textContent = nfts.reduce((a, b) => a + Number(b.sell_price), 0).toFixed(0);
    sellAllBtn.classList.remove('hidden');
  } else sellAllBtn.classList.add('hidden');
  const list = inventoryItems.filter(i => i.item_type === currentInvCategory);
  document.getElementById('inventoryGrid').innerHTML = list.length ? list.map(it => `
    <div class="inv-card ${it.item_type === 'nft' ? 'nft-card' : ''}">
      ${getItemArt(it.item_name, it.item_type, 58)}<div class="inv-name">${it.item_name}</div>
      <button type="button" class="sell-one-btn" onclick="sellSingleItem(${it.id})">Продать за ${Number(it.sell_price).toFixed(0)} ${starImg(12)}</button>
    </div>`).join('') : `<div class="inv-empty">${currentInvCategory === 'nft' ? 'NFT пока нет' : 'Обычных подарков пока нет'}</div>`;
}
async function sellSingleItem(id) {
  const { data } = await sb.rpc('sell_inventory_item', { p_tg_id: tgUser.id, p_item_id: id });
  if (data?.balance !== undefined) { updateBalanceDisplay(data.balance); inventoryItems = inventoryItems.filter(i => i.id !== id); renderInventory(); showToast('Продано!'); }
}
async function sellAllNfts() {
  const { data } = await sb.rpc('sell_all_nfts', { p_tg_id: tgUser.id });
  if (data?.balance !== undefined) { updateBalanceDisplay(data.balance); inventoryItems = inventoryItems.filter(i => i.item_type !== 'nft'); renderInventory(); showToast('Все NFT проданы!'); }
}
function hideSplash() {
  document.getElementById('splashScreen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
}
async function boot() {
  setTimeout(hideSplash, 1500);
  const name = tgUser.username ? '@' + tgUser.username : tgUser.first_name;
  const init = (tgUser.first_name || 'U')[0].toUpperCase();
  document.getElementById('userName').textContent = name; document.getElementById('profileNick').textContent = name;
  document.getElementById('userInitial').textContent = init; document.getElementById('profileInitial').textContent = init;
  document.getElementById('profileId').textContent = 'ID: ' + tgUser.id;
  if (tgUser.photo_url) {
    ['userAvatar','profileAvatar'].forEach(id => { const el = document.getElementById(id); el.src = tgUser.photo_url; el.classList.remove('hidden'); });
    ['userInitial','profileInitial'].forEach(id => document.getElementById(id).classList.add('hidden'));
  }
  renderCasesGrid();
  document.getElementById('loaderBar').style.width = '50%';
  try {
    const room = sb.channel('skebup-online', { config: { presence: { key: tgUser.id + '_' + Math.random().toString(36).slice(2,6) } } });
    room.on('presence', { event: 'sync' }, () => { document.getElementById('onlineCount').textContent = Math.max(1, Object.keys(room.presenceState()).length); })
        .subscribe(async s => { if (s === 'SUBSCRIBED') await room.track({ t: Date.now() }); });
    const { data } = await sb.rpc('auth_user', { p_tg_id: tgUser.id, p_username: tgUser.username || tgUser.first_name, p_first_name: tgUser.first_name });
    if (data) updateUserStatsUI(data);
      refStatsCache = { count: data.ref_count || 0, earned: data.ref_earned || 0 };
      const urlRef = new URLSearchParams(window.location.search).get('ref') || (tg?.initDataUnsafe?.start_param || '').replace('ref_', '');
      if (urlRef && Number(urlRef) && Number(urlRef) !== tgUser.id) { sb.rpc('register_referral', { p_tg_id: tgUser.id, p_ref_id: Number(urlRef) }); }
  } catch (e) {}
  document.getElementById('loaderBar').style.width = '100%';
  setTimeout(hideSplash, 400);
}
boot();





// === SKEBUP WALLET (v21) ===
const SKEB_URL = "https://saletpdeomcsjljzqubp.supabase.co";
const SKEB_KEY = "sb_publishable_Hwa6x8v15mc58nxzc0Kttg_pH_NXZ8A";
const SKEB_API = SKEB_URL + "/functions/v1/tg-bot";

function getSb() {
  if (window.supabaseClient) return window.supabaseClient;
  if (typeof supabase !== "undefined" && supabase.from) return supabase;
  if (window.supabase?.createClient && SKEB_KEY) {
    window.supabaseClient = window.supabase.createClient(SKEB_URL, SKEB_KEY);
    return window.supabaseClient;
  }
  return null;
}
function getU() {
  const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (u?.id) return u;
  const id = Number((document.querySelector(".user-id,#profileId")?.textContent || "").replace(/\D/g, ""));
  return { id: id || 0, username: "user" };
}
window.closeWalletModals = () => ["depositModal","withdrawModal","promoModal"].forEach(i => document.getElementById(i)?.classList.add("hidden"));
window.openDepositModal = () => {
  window.closeWalletModals();
  const u = getU(), el = document.getElementById("tonMemoText");
  if (el && u.id) el.textContent = "skeb_" + u.id;
  window.recalcCryptoTon();
  document.getElementById("depositModal")?.classList.remove("hidden");
};
window.openWithdrawModal = () => { window.closeWalletModals(); document.getElementById("withdrawModal")?.classList.remove("hidden"); };
window.openPromoModal = () => { window.closeWalletModals(); document.getElementById("promoModal")?.classList.remove("hidden"); };
window.switchDepMethod = (m) => {
  const s = m === "stars";
  document.getElementById("depStarsPane")?.classList.toggle("hidden", !s);
  document.getElementById("depCryptoPane")?.classList.toggle("hidden", s);
  document.getElementById("depTabStars")?.classList.toggle("active", s);
  document.getElementById("depTabCrypto")?.classList.toggle("active", !s);
};
window.setDepStars = (v) => { const i = document.getElementById("depStarsInput"); if (i) i.value = v; };
window.recalcCryptoTon = () => {
  const s = Number(document.getElementById("depCryptoStarsInput")?.value || 0);
  const o = document.getElementById("cryptoTonNeed");
  if (o) o.textContent = (s / 130).toFixed(3) + " TON";
};
window.copyTonDetails = () => {
  const w = "UQDVnyA5v_uLgb7lh_JRe5RfPVhj0MebqrRt0LdlJkavsQuP";
  const memo = document.getElementById("tonMemoText")?.textContent || "skeb_0";
  navigator.clipboard?.writeText(w);
  alert("Кошелёк скопирован!\nКомментарий: " + memo);
};
window.payWithStars = async () => { try {
  const u = getU(), amt = Math.floor(Number(document.getElementById("depStarsInput")?.value || 0));
  if (!amt || amt < 1) return alert("Введите сумму в ⭐");
  const r = await fetch(SKEB_API + "/create-stars-invoice", { method:"POST", headers:{"Content-Type":"application/json","apikey":SKEB_KEY,"Authorization":"Bearer "+SKEB_KEY}, body:JSON.stringify({user_id:u.id,amount:amt}) });
  const d = await r.json();
  if (d.ok && d.link && window.Telegram?.WebApp?.openInvoice) window.Telegram.WebApp.openInvoice(d.link, s => s === "paid" && location.reload());
  else alert("Ошибка чека: " + (d.error || "проверь BOT_TOKEN")); } catch(e) { alert("Ошибка сети: " + e.message); }
};
window.verifyTonPayment = async () => { try {
  const u = getU();
  const r = await fetch(SKEB_API + "/check-ton", { method:"POST", headers:{"Content-Type":"application/json","apikey":SKEB_KEY,"Authorization":"Bearer "+SKEB_KEY}, body:JSON.stringify({user_id:u.id}) });
  const d = await r.json();
  if (d.credited > 0) { alert("Зачислено " + d.credited + " ⭐!"); location.reload(); }
  else alert("Перевод skeb_" + u.id + " пока не найден. Подожди 15 сек."); } catch(e) { alert("Ошибка TON: " + e.message); }
};
window.submitWithdrawStars = async () => {
  const sb = getSb(); if (!sb) return alert("Нет связи с базой");
  const u = getU(), amt = Number(document.getElementById("withdrawStarsInput")?.value || 0);
  const { data, error } = await sb.rpc("request_withdrawal", { p_user_id: u.id, p_amount: amt });
  if (error) return alert("Ошибка базы: " + error.message);
  if (!data?.ok) return alert(data?.error || "Ошибка вывода");
  fetch(SKEB_API + "/notify-withdraw", { method:"POST", headers:{"Content-Type":"application/json","apikey":SKEB_KEY,"Authorization":"Bearer "+SKEB_KEY}, body:JSON.stringify({user_id:u.id,username:u.username,amount:amt,tx_id:data.tx_id}) }).catch(()=>{});
  alert("Заявка на вывод " + amt + " ⭐ создана!"); location.reload();
};
window.submitPromoCode = async () => {
  const sb = getSb(); if (!sb) return alert("Нет связи с базой");
  const u = getU(), code = (document.getElementById("promoCodeInput")?.value || "").trim();
  if (!code) return alert("Введите промокод");
  const { data, error } = await sb.rpc("activate_promo", { p_user_id: u.id, p_code: code });
  if (error) return alert("Ошибка базы: " + error.message);
  if (!data?.ok) return alert(data?.error || "Промокод недействителен");
  alert("Промокод активирован! +" + data.reward + " ⭐"); location.reload();
};


// --- РЕФЕРАЛЬНАЯ СИСТЕМА ---
let refStatsCache = { count: 0, earned: 0 };

function getMyRefUrl() {
  return 'https://' + 't.me/skebup_bot?start=ref_' + tgUser.id;
}

function openRefModal() {
  document.getElementById('myRefLinkText').textContent = getMyRefUrl();
  document.getElementById('refCountVal').textContent = refStatsCache.count + ' чел.';
  document.getElementById('refEarnedVal').innerHTML = Number(refStatsCache.earned).toFixed(2) + ' ' + starImg(13);
  document.getElementById('refModal').classList.remove('hidden');
}

function closeRefModal() {
  document.getElementById('refModal').classList.add('hidden');
}

function copyMyRefLink() {
  navigator.clipboard?.writeText(getMyRefUrl());
  showToast('Реферальная ссылка скопирована!');
}

function shareMyRefLink() {
  const url = encodeURIComponent(getMyRefUrl());
  const text = encodeURIComponent('Залетай в SkebUp — открывай кейсы с подарками и NFT Telegram!');
  const shareUrl = 'https://' + `t.me/share/url?url=${url}&text=${text}`;
  if (tg?.openTelegramLink) tg.openTelegramLink(shareUrl);
  else window.open(shareUrl, '_blank');
}
