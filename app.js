const SUPABASE_URL = 'https://saletpdeomcsjljzqubp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Hwa6x8v15mc58nxzc0Kttg_pH_NXZ8A';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.setHeaderColor) tg.setHeaderColor('#0f1115');
  if (tg.setBackgroundColor) tg.setBackgroundColor('#0f1115');
}

const rawUser = tg?.initDataUnsafe?.user;
const tgUser = rawUser ? {
  id: rawUser.id,
  username: rawUser.username || '',
  first_name: rawUser.first_name || 'Игрок',
  last_name: rawUser.last_name || '',
  photo_url: rawUser.photo_url || ''
} : {
  id: 999000111,
  username: 'guest_tg',
  first_name: 'Гость',
  last_name: '',
  photo_url: ''
};

let currentBalance = 0;
let isRolling = false;

function renderUserProfile() {
  const displayName = tgUser.username ? '@' + tgUser.username : tgUser.first_name;
  const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ');
  const initial = (tgUser.first_name || 'U').toUpperCase();

  document.getElementById('userName').textContent = displayName;
  document.getElementById('userInitial').textContent = initial;
  document.getElementById('profileFullName').textContent = fullName;
  document.getElementById('profileUsername').textContent = tgUser.username ? '@' + tgUser.username : 'Без юзернейма';
  document.getElementById('profileId').textContent = 'TG ID: ' + tgUser.id;
  document.getElementById('profileInitial').textContent = initial;

  if (tgUser.photo_url) {
    const topImg = document.getElementById('userAvatar');
    const profImg = document.getElementById('profileAvatar');
    topImg.src = tgUser.photo_url;
    profImg.src = tgUser.photo_url;
    topImg.classList.remove('hidden');
    profImg.classList.remove('hidden');
    document.getElementById('userInitial').classList.add('hidden');
    document.getElementById('profileInitial').classList.add('hidden');
  }
}

function updateBalanceUI(val) {
  currentBalance = Number(val);
  document.getElementById('balance').textContent = currentBalance.toFixed(2);
  document.getElementById('profileBalance').textContent = currentBalance.toFixed(2) + ' RUB';
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const target = document.getElementById('tab-' + tabName);
  if (target) target.classList.add('active');
  const navBtn = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
  if (navBtn) navBtn.classList.add('active');
}

function openGame(game) {
  if (game === 'dice') switchTab('dice');
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
}

function startOnlineCounter() {
  let count = 138 + Math.floor(Math.random() * 25);
  const el = document.getElementById('onlineCount');
  el.textContent = count;
  setInterval(() => {
    const delta = Math.floor(Math.random() * 5) - 2;
    count = Math.max(85, count + delta);
    el.textContent = count;
  }, 4500);
}

async function bootApp() {
  const bar = document.getElementById('loaderBar');
  const status = document.getElementById('splashStatus');

  renderUserProfile();
  startOnlineCounter();
  updateStats();

  bar.style.width = '35%';
  status.textContent = 'Авторизация аккаунта Telegram...';

  const authPromise = sb.rpc('auth_user', {
    p_tg_id: tgUser.id,
    p_username: tgUser.username || tgUser.first_name,
    p_first_name: tgUser.first_name
  });

  await new Promise(r => setTimeout(r, 800));
  bar.style.width = '75%';
  status.textContent = 'Синхронизация баланса...';

  const { data } = await authPromise;
  if (data && data.balance !== undefined) {
    updateBalanceUI(data.balance);
  }
  await loadHistory();

  await new Promise(r => setTimeout(r, 700));
  bar.style.width = '100%';
  status.textContent = 'Готово!';

  await new Promise(r => setTimeout(r, 300));
  const splash = document.getElementById('splashScreen');
  splash.style.opacity = '0';
  setTimeout(() => {
    splash.classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
  }, 350);
}

const chanceSlider = document.getElementById('chanceSlider');
const betInput = document.getElementById('betInput');

function updateStats() {
  const chance = Number(chanceSlider.value);
  const bet = Math.max(1, Number(betInput.value) || 0);
  const mult = +(98 / chance).toFixed(2);
  const win = +(bet * mult).toFixed(2);

  document.getElementById('chanceVal').textContent = chance + '%';
  document.getElementById('multVal').textContent = mult + 'x';
  document.getElementById('winAmount').textContent = win.toFixed(2);
  document.getElementById('underTarget').textContent = chance;
  document.getElementById('overTarget').textContent = 100 - chance;
}

function setBetMult(factor) {
  const cur = Number(betInput.value) || 10;
  betInput.value = Math.max(1, Math.floor(cur * factor));
  updateStats();
}

function setMaxBet() {
  betInput.value = Math.max(1, Math.floor(currentBalance));
  updateStats();
}

async function loadHistory() {
  const { data } = await sb
    .from('bets')
    .select('*')
    .eq('tg_id', tgUser.id)
    .order('id', { ascending: false })
    .limit(8);

  if (!data) return;
  document.getElementById('profileBetsCount').textContent = data.length;

  const list = document.getElementById('historyList');
  if (data.length === 0) return;

  list.innerHTML = data.map(item => {
    const isWin = Number(item.payout) > 0;
    return `<div class="history-item">
      <span>Dice • Ставка ${Number(item.bet).toFixed(0)} (${item.multiplier}x)</span>
      <span class="${isWin ? 'res-win' : 'res-lose'}">
        ${isWin ? '+' + Number(item.payout).toFixed(2) : '-' + Number(item.bet).toFixed(2)}
      </span>
    </div>`;
  }).join('');
}

async function playDice(isOver) {
  if (isRolling) return;
  const bet = Number(betInput.value);
  const chance = Number(chanceSlider.value);

  if (bet <= 0 || bet > currentBalance) {
    showToast('Недостаточно средств на балансе');
    return;
  }

  isRolling = true;
  const btnU = document.getElementById('btnUnder');
  const btnO = document.getElementById('btnOver');
  const rollEl = document.getElementById('rollNumber');
  const statusEl = document.getElementById('rollStatus');

  btnU.disabled = true;
  btnO.disabled = true;
  statusEl.textContent = 'Проверка результата...';

  const { data, error } = await sb.rpc('play_dice', {
    p_tg_id: tgUser.id,
    p_bet: bet,
    p_chance: chance,
    p_is_over: isOver
  });

  if (error || data?.error) {
    showToast(data?.error || 'Ошибка сервера');
  } else {
    updateBalanceUI(data.balance);
    rollEl.textContent = Number(data.roll).toFixed(2);
    rollEl.className = 'roll-number ' + (data.win ? 'win' : 'lose');
    statusEl.textContent = data.win
      ? `Выигрыш +${Number(data.payout).toFixed(2)} RUB`
      : 'Мимо, попробуй еще раз';
    if (tg?.HapticFeedback) {
      tg.HapticFeedback.notificationOccurred(data.win ? 'success' : 'error');
    }
    loadHistory();
  }

  isRolling = false;
  btnU.disabled = false;
  btnO.disabled = false;
}

async function claimBonus() {
  const { data } = await sb.rpc('claim_bonus', { p_tg_id: tgUser.id });
  if (data?.error) {
    showToast(data.error);
  } else if (data?.balance !== undefined) {
    updateBalanceUI(data.balance);
    showToast('Бонус +500 RUB зачислен!');
  }
}

document.getElementById('bonusBtn').addEventListener('click', claimBonus);
chanceSlider.addEventListener('input', updateStats);
betInput.addEventListener('input', updateStats);
document.getElementById('btnUnder').addEventListener('click', () => playDice(false));
document.getElementById('btnOver').addEventListener('click', () => playDice(true));

bootApp();
