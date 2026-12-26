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
  photo_url: rawUser.photo_url || ''
} : {
  id: 999000111,
  username: 'guest',
  first_name: 'Гость',
  photo_url: ''
};

function renderUserInfo() {
  const displayName = tgUser.username ? '@' + tgUser.username : tgUser.first_name;
  const initial = (tgUser.first_name || 'U')[0].toUpperCase();

  document.getElementById('userName').textContent = displayName;
  document.getElementById('userInitial').textContent = initial;

  document.getElementById('profileNick').textContent = displayName;
  document.getElementById('profileId').textContent = 'ID: ' + tgUser.id;
  document.getElementById('profileInitial').textContent = initial;

  if (tgUser.photo_url) {
    const imgTop = document.getElementById('userAvatar');
    const imgProf = document.getElementById('profileAvatar');
    imgTop.src = tgUser.photo_url;
    imgProf.src = tgUser.photo_url;
    imgTop.classList.remove('hidden');
    imgProf.classList.remove('hidden');
    document.getElementById('userInitial').classList.add('hidden');
    document.getElementById('profileInitial').classList.add('hidden');
  }
}

function updateUserStatsUI(userRow) {
  const bal = Number(userRow.balance) || 0;
  const dep = Number(userRow.total_deposited) || 0;
  const wdr = Number(userRow.total_withdrawn) || 0;
  const lost = Number(userRow.total_lost) || 0;
  const cases = Number(userRow.total_cases_spent) || 0;

  document.getElementById('balance').textContent = bal.toFixed(2);
  document.getElementById('statDeposited').textContent = dep.toFixed(2) + ' ₽';
  document.getElementById('statWithdrawn').textContent = wdr.toFixed(2) + ' ₽';
  document.getElementById('statLost').textContent = lost.toFixed(2) + ' ₽';
  document.getElementById('statCases').textContent = cases.toFixed(2) + ' ₽';
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const target = document.getElementById('tab-' + tabName);
  if (target) target.classList.add('active');

  const navBtn = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
  if (navBtn) navBtn.classList.add('active');

  const topbar = document.getElementById('mainTopbar');
  if (tabName === 'home' || tabName === 'games') {
    topbar.classList.remove('hidden');
  } else {
    topbar.classList.add('hidden');
  }
}

function initRealOnline() {
  const room = sb.channel('skebup-online', {
    config: { presence: { key: String(tgUser.id) + '_' + Math.random().toString(36).slice(2, 6) } }
  });

  room
    .on('presence', { event: 'sync' }, () => {
      const state = room.presenceState();
      const realUsersCount = Math.max(1, Object.keys(state).length);
      document.getElementById('onlineCount').textContent = realUsersCount;
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await room.track({ online_at: new Date().toISOString() });
      }
    });
}

async function bootApp() {
  const bar = document.getElementById('loaderBar');
  const status = document.getElementById('splashStatus');

  renderUserInfo();
  initRealOnline();

  bar.style.width = '40%';
  status.textContent = 'Авторизация Telegram...';

  const authPromise = sb.rpc('auth_user', {
    p_tg_id: tgUser.id,
    p_username: tgUser.username || tgUser.first_name,
    p_first_name: tgUser.first_name
  });

  await new Promise(r => setTimeout(r, 700));
  bar.style.width = '80%';
  status.textContent = 'Загрузка данных...';

  const { data } = await authPromise;
  if (data) {
    updateUserStatsUI(data);
  }

  await new Promise(r => setTimeout(r, 600));
  bar.style.width = '100%';

  await new Promise(r => setTimeout(r, 250));
  const splash = document.getElementById('splashScreen');
  splash.style.opacity = '0';
  setTimeout(() => {
    splash.classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
  }, 300);
}

bootApp();
