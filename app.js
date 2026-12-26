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
let caseMult = 1;
let turboMode = false;
let isSpinning = false;

// Прорисованные SVG-картинки кейсов и призов (без эмодзи)
function renderCaseArt(idx, hasNft) {
  const palettes = [
    ['#2563eb','#1e3a8a'],['#059669','#064e3b'],['#7c3aed','#4c1d95'],
    ['#d97706','#78350f'],['#dc2626','#7f1d1d'],['#0891b2','#164e63']
  ];
  const [c1, c2] = palettes[idx % palettes.length];
  const badge = hasNft ? '#fbbf24' : '#93c5fd';
  return `<svg width="64" height="54" viewBox="0 0 64 54" fill="none">
    <rect x="6" y="14" width="52" height="34" rx="8" fill="${c2}" stroke="${c1}" stroke-width="2"/>
    <path d="M6 22C6 17.5 9.5 14 14 14H50C54.5 14 58 17.5 58 22V26H6V22Z" fill="${c1}"/>
    <rect x="25" y="21" width="14" height="10" rx="3" fill="#0f1115" stroke="${badge}" stroke-width="1.8"/>
    <circle cx="32" cy="26" r="2" fill="${badge}"/>
    <path d="M22 14V10C22 8.3 23.3 7 25 7H39C40.7 7 42 8.3 42 10V14" stroke="${c1}" stroke-width="2.2"/>
  </svg>`;
}

function renderItemSvg(key, size = 26) {
  if (key === 'stars') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#fbbf24"><path d="M12 2l2.9 6.3 6.9.9-5 4.8 1.2 6.8L12 17.6 6 20.8l1.2-6.8-5-4.8 6.9-.9L12 2z"/></svg>`;
  if (key === 'nft') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><circle cx="12" cy="12" r="3" fill="#fbbf24"/></svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-3-5-3-5 0s5 0 5 0zm0 0c2-3 5-3 5 0s-5 0-5 0z"/></svg>`;
}

// Реальные цены обычных подарков TG (в рублях по курсу Stars)
const REAL_GIFTS = [
  { name: 'Сердце TG (15⭐)', value: 23 },
  { name: 'Мишка TG (15⭐)', value: 23 },
  { name: 'Подарок TG (25⭐)', value: 38 },
  { name: 'Роза TG (25⭐)', value: 38 },
  { name: 'Торт TG (50⭐)', value: 75 },
  { name: 'Букет TG (50⭐)', value: 75 },
  { name: 'Ракета TG (50⭐)', value: 75 },
  { name: 'Кубок TG (100⭐)', value: 150 },
  { name: 'Кольцо TG (100⭐)', value: 150 },
  { name: 'Алмаз TG (100⭐)', value: 150 }
];

// Минимальные floor-цены реальных Telegram NFT
const REAL_NFTS = [
  { name: 'Lol Pop NFT', value: 320 },
  { name: 'Homemade Cake NFT', value: 410 },
  { name: 'Cookie Heart NFT', value: 480 },
  { name: 'B-Day Candle NFT', value: 550 },
  { name: 'Desk Calendar NFT', value: 690 },
  { name: 'Lunar Snake NFT', value: 850 },
  { name: 'Star Notepad NFT', value: 1150 },
  { name: 'Skull Flower NFT', value: 1650 },
  { name: 'Vintage Cigar NFT', value: 2400 },
  { name: 'Magic Potion NFT', value: 3100 },
  { name: 'Signet Ring NFT', value: 4200 },
  { name: 'Swiss Watch NFT', value: 5800 },
  { name: 'Astral Shard NFT', value: 7900 },
  { name: 'Precious Peach NFT', value: 11500 },
  { name: 'Durov Cap NFT', value: 19500 },
  { name: 'Plush Pepe NFT', value: 48000 }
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

// Формирование 50 кейсов с жестким анти-окупом (~92% не окуп)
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
    { name: `${Math.max(1, Math.round(s1 / 1.5))} Stars`, type: 'stars', icon: 'stars', value: s1, weight: 46 },
    { name: `${Math.max(2, Math.round(s2 / 1.5))} Stars`, type: 'stars', icon: 'stars', value: s2, weight: 28 },
    { name: gLow.name, type: 'gift', icon: 'gift', value: gLow.value, weight: 12 },
    { name: `${Math.max(3, Math.round(s3 / 1.5))} Stars`, type: 'stars', icon: 'stars', value: s3, weight: 7 }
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
  setTimeout(() => {
    document.getElementById('splashScreen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
  }, 400);
}
boot();
