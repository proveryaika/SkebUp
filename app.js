const SUPABASE_URL = 'https://saletpdeomcsjljzqubp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Hwa6x8v15mc58nxzc0Kttg_pH_NXZ8A';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }

const rawUser = tg?.initDataUnsafe?.user;
const tgUser = rawUser ? {
  id: rawUser.id, username: rawUser.username || '',
  first_name: rawUser.first_name || 'Игрок', photo_url: rawUser.photo_url || ''
} : { id: 999000111, username: 'guest', first_name: 'Гость', photo_url: '' };

let currentBalance = 0;
let inventoryItems = [];
let currentInvCategory = 'gift';
let activeCase = null;
let isSpinning = false;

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

const CASE_ICONS = ['📦','🎁','🎲','🧭','🪙','🏮','💎','🔮','🧿','⚡','🔥','🚀','👑','🏆','💼','🛸','💠','🎰'];
const REG_GIFTS = [
  {name:'Мишка TG',icon:'🧸'},{name:'Сердце TG',icon:'💝'},{name:'Роза TG',icon:'🌹'},
  {name:'Подарок TG',icon:'🎁'},{name:'Торт TG',icon:'🎂'},{name:'Букет TG',icon:'💐'},
  {name:'Ракета TG',icon:'🚀'},{name:'Кубок TG',icon:'🏆'},{name:'Кольцо TG',icon:'💍'},{name:'Алмаз TG',icon:'💎'}
];
const NFT_GIFTS = [
  {name:'Lunar Snake NFT',icon:'🐍',m:1.6},{name:'Star Notepad NFT',icon:'📒',m:1.8},
  {name:'Candy Cane NFT',icon:'🍬',m:2.0},{name:'Skull Flower NFT',icon:'💀',m:2.2},
  {name:'Magic Potion NFT',icon:'🧪',m:2.5},{name:'Signet Ring NFT',icon:'💍',m:2.8},
  {name:'Astral Shard NFT',icon:'💠',m:3.2},{name:'Precious Peach NFT',icon:'🍑',m:3.6},
  {name:'Durov Cap NFT',icon:'🧢',m:4.2},{name:'Plush Pepe NFT',icon:'🐸',m:5.0}
];

const CASES_DATA = CASE_PRICES.map((price, idx) => {
  const hasNft = idx >= 18;
  const g1 = REG_GIFTS[idx % REG_GIFTS.length];
  const g2 = REG_GIFTS[(idx + 3) % REG_GIFTS.length];
  const g3 = REG_GIFTS[(idx + 6) % REG_GIFTS.length];
  const drops = [
    { name: `${Math.max(3, Math.round(price * 0.25))} Stars`, type: 'stars', icon: '⭐', value: Math.max(3, Math.round(price * 0.25)), weight: 34 },
    { name: `${Math.max(5, Math.round(price * 0.45))} Stars`, type: 'stars', icon: '⭐', value: Math.max(5, Math.round(price * 0.45)), weight: 22 },
    { name: g1.name, type: 'gift', icon: g1.icon, value: Math.max(8, Math.round(price * 0.42)), weight: 18 },
    { name: `${Math.max(8, Math.round(price * 0.72))} Stars`, type: 'stars', icon: '🌟', value: Math.max(8, Math.round(price * 0.72)), weight: 11 },
    { name: g2.name, type: 'gift', icon: g2.icon, value: Math.max(12, Math.round(price * 0.68)), weight: 8 },
    { name: `${Math.round(price * 1.35)} Stars`, type: 'stars', icon: '✨', value: Math.round(price * 1.35), weight: 4 }
  ];
  if (!hasNft) {
    drops.push({ name: g3.name, type: 'gift', icon: g3.icon, value: Math.max(20, Math.round(price * 1.25)), weight: 3 });
  } else {
    const n1 = NFT_GIFTS[idx % NFT_GIFTS.length];
    const n2 = NFT_GIFTS[(idx + 4) % NFT_GIFTS.length];
    drops.push({ name: n1.name, type: 'nft', icon: n1.icon, value: Math.round(price * n1.m), weight: 2.2 });
    drops.push({ name: n2.name, type: 'nft', icon: n2.icon, value: Math.round(price * n2.m), weight: 0.8 });
  }
  return { id: idx + 1, title: `Кейс #${idx + 1} • ${CASE_NAMES[idx]}`, price, icon: CASE_ICONS[idx % CASE_ICONS.length], hasNft, drops };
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
  document.getElementById('statDeposited').textContent = (Number(u.total_deposited) || 0).toFixed(2) + ' ₽';
  document.getElementById('statWithdrawn').textContent = (Number(u.total_withdrawn) || 0).toFixed(2) + ' ₽';
  document.getElementById('statLost').textContent = (Number(u.total_lost) || 0).toFixed(2) + ' ₽';
  document.getElementById('statCases').textContent = (Number(u.total_cases_spent) || 0).toFixed(2) + ' ₽';
}

function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(e => e.classList.remove('active'));
  document.getElementById('tab-' + tab)?.classList.add('active');
  const nt = tab === 'inventory' ? 'profile' : tab;
  document.querySelector(`.nav-item[data-tab="${nt}"]`)?.classList.add('active');
  document.getElementById('mainTopbar').classList.toggle('hidden', !(tab === 'home' || tab === 'games'));
}

function renderCasesGrid() {
  document.getElementById('casesGrid').innerHTML = CASES_DATA.map(c => `
    <div class="case-card" onclick="openCaseModal(${c.id})">
      <span class="case-tier-tag ${c.hasNft ? 'nft-tier' : ''}">${c.hasNft ? 'STARS + NFT' : 'STARS + ПОДАРКИ'}</span>
      <div class="case-emoji">${c.icon}</div>
      <div class="case-title">${c.title}</div>
      <div class="case-price-pill">${c.price} ₽</div>
    </div>`).join('');
}

function buildTape(drops, winItem, winIdx) {
  const tr = document.getElementById('rouletteTrack');
  tr.style.transition = 'none'; tr.style.transform = 'translateX(0px)';
  const arr = [];
  for (let i = 0; i < 36; i++) arr.push(i === winIdx && winItem ? winItem : drops[Math.floor(Math.random() * drops.length)]);
  tr.innerHTML = arr.map(it => `<div class="r-item ${it.type === 'nft' ? 'nft' : ''}"><span>${it.icon}</span><small>${it.name}</small></div>`).join('');
}

function openCaseModal(id) {
  if (isSpinning) return;
  activeCase = CASES_DATA.find(c => c.id === id);
  if (!activeCase) return;
  document.getElementById('modalCaseTitle').textContent = activeCase.title;
  document.getElementById('modalCaseSubtitle').textContent = activeCase.hasNft ? 'Stars, обычные подарки и NFT' : 'Только Stars и обычные подарки';
  document.getElementById('modalCasePrice').textContent = activeCase.price;
  document.getElementById('dropResultBanner').classList.add('hidden');
  document.getElementById('spinCaseBtn').disabled = false;
  buildTape(activeCase.drops, null, -1);
  document.getElementById('modalDropsList').innerHTML = activeCase.drops.map(d =>
    `<div class="drop-chip ${d.type === 'nft' ? 'nft' : ''}"><span class="d-ico">${d.icon}</span><span class="d-name">${d.name}</span><span class="d-val">${d.value} ₽</span></div>`
  ).join('');
  document.getElementById('caseModal').classList.remove('hidden');
}

function closeCaseModal() { if (!isSpinning) document.getElementById('caseModal').classList.add('hidden'); }

async function spinCurrentCase() {
  if (!activeCase || isSpinning) return;
  if (currentBalance < activeCase.price) return showToast('Недостаточно средств на балансе');
  isSpinning = true;
  const btn = document.getElementById('spinCaseBtn');
  const ban = document.getElementById('dropResultBanner');
  btn.disabled = true; ban.classList.add('hidden');

  const tot = activeCase.drops.reduce((s, d) => s + d.weight, 0);
  let r = Math.random() * tot, won = activeCase.drops[0];
  for (const d of activeCase.drops) { if (r < d.weight) { won = d; break; } r -= d.weight; }

  const winIdx = 28;
  buildTape(activeCase.drops, won, winIdx);

  const { data, error } = await sb.rpc('open_case_tx', {
    p_tg_id: tgUser.id, p_case_price: activeCase.price, p_item_name: won.name,
    p_item_type: won.type, p_item_icon: won.icon, p_item_value: won.value
  });
  if (error || data?.error) { showToast(data?.error || 'Ошибка'); isSpinning = false; btn.disabled = false; return; }

  const tr = document.getElementById('rouletteTrack');
  requestAnimationFrame(() => {
    tr.style.transition = 'transform 3.3s cubic-bezier(0.12, 0.85, 0.22, 1)';
    tr.style.transform = `translateX(-${winIdx * 86 + 39}px)`;
  });

  setTimeout(() => {
    updateBalanceDisplay(data.balance);
    if (data.total_cases_spent !== undefined) document.getElementById('statCases').textContent = Number(data.total_cases_spent).toFixed(2) + ' ₽';
    ban.textContent = won.type === 'stars' ? `Выпало: ${won.icon} ${won.name} (+${won.value} ₽)` : `Выпало: ${won.icon} ${won.name} (в инвентарь)`;
    ban.classList.remove('hidden');
    isSpinning = false; btn.disabled = false;
  }, 3450);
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
      <div class="inv-ico">${it.item_icon}</div><div class="inv-name">${it.item_name}</div>
      <button type="button" class="sell-one-btn" onclick="sellSingleItem(${it.id})">Продать за ${Number(it.sell_price).toFixed(0)} ₽</button>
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

async function boot() {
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
  const room = sb.channel('skebup-online', { config: { presence: { key: tgUser.id + '_' + Math.random().toString(36).slice(2,6) } } });
  room.on('presence', { event: 'sync' }, () => { document.getElementById('onlineCount').textContent = Math.max(1, Object.keys(room.presenceState()).length); })
      .subscribe(async s => { if (s === 'SUBSCRIBED') await room.track({ t: Date.now() }); });

  document.getElementById('loaderBar').style.width = '50%';
  const { data } = await sb.rpc('auth_user', { p_tg_id: tgUser.id, p_username: tgUser.username || tgUser.first_name, p_first_name: tgUser.first_name });
  if (data) updateUserStatsUI(data);
  document.getElementById('loaderBar').style.width = '100%';
  setTimeout(() => { document.getElementById('splashScreen').classList.add('hidden'); document.getElementById('app').classList.remove('hidden'); }, 400);
}
boot();
