const GOLD_STAR_SVG = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
  <path d="M32 5C34.1 5 35.8 6.2 36.7 8.1L42.8 20.6L56.5 22.6C58.6 22.9 60.1 24.4 60.5 26.4C60.9 28.4 60.1 30.4 58.5 31.8L48.5 41.4L50.9 55.1C51.3 57.2 50.4 59.3 48.7 60.5C47 61.7 44.7 61.9 42.8 60.9L32 55.1L21.2 60.9C19.3 61.9 17 61.7 15.3 60.5C13.6 59.3 12.7 57.2 13.1 55.1L15.5 41.4L5.5 31.8C3.9 30.4 3.1 28.4 3.5 26.4C3.9 24.4 5.4 22.9 7.5 22.6L21.2 20.6L27.3 8.1C28.2 6.2 29.9 5 32 5Z" fill="#FACC15" stroke="#EA580C" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M12 27.5L32 34L22 41.5" fill="#EA580C" stroke="#EA580C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M32 10.5L36.5 20" stroke="#FEF9C3" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
  <path d="M47 26.5L54 27.5" stroke="#FEF9C3" stroke-width="2.8" stroke-linecap="round" opacity="0.8"/>
</svg>`;

function starImg(size = 15) {
  return `<span class="c-star" style="width:${size}px;height:${size}px;display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;">${GOLD_STAR_SVG(size)}</span>`;
}

const TG_REAL_MEDIA = {
  // Обычные подарки Telegram
  'сердце': { type: 'orig', val: '5170145012310081615' },
  'мишка': { type: 'orig', val: '5170233102089322756' },
  'подарок': { type: 'orig', val: '5170250947678437525' },
  'роза': { type: 'orig', val: '5168103777563050263' },
  'торт': { type: 'orig', val: '5170144170496491616' },
  'букет': { type: 'orig', val: '5170314324215857265' },
  'ракета': { type: 'orig', val: '5170564780938756245' },
  'кубок': { type: 'orig', val: '5168043875654172773' },
  'кольцо': { type: 'orig', val: '5170690322832818290' },
  'алмаз': { type: 'orig', val: '5170521118301225164' },

  // Все 16 коллекционных NFT Telegram (рабочий CDN changes.tg)
  'lol pop': { type: 'model', val: 'Lol Pop' },
  'homemade cake': { type: 'model', val: 'Homemade Cake' },
  'cookie heart': { type: 'model', val: 'Cookie Heart' },
  'b-day candle': { type: 'model', val: 'B-Day Candle' },
  'desk calendar': { type: 'model', val: 'Desk Calendar' },
  'lunar snake': { type: 'model', val: 'Lunar Snake' },
  'star notepad': { type: 'model', val: 'Star Notepad' },
  'skull flower': { type: 'model', val: 'Skull Flower' },
  'vintage cigar': { type: 'model', val: 'Vintage Cigar' },
  'magic potion': { type: 'model', val: 'Magic Potion' },
  'signet ring': { type: 'model', val: 'Signet Ring' },
  'swiss watch': { type: 'model', val: 'Swiss Watch' },
  'astral shard': { type: 'model', val: 'Astral Shard' },
  'precious peach': { type: 'model', val: 'Precious Peach' },
  'durov cap': { type: 'model', val: "Durov's Cap" },
  'plush pepe': { type: 'model', val: 'Plush Pepe' }
};

function getItemArt(name, type = 'gift', size = 42) {
  const n = String(name || '').toLowerCase();
  if (type === 'stars' || n.includes('stars')) return starImg(size);

  let found = null;
  for (const key of Object.keys(TG_REAL_MEDIA)) {
    if (n.includes(key)) { found = TG_REAL_MEDIA[key]; break; }
  }

  const base = 'https://' + 'cdn.changes.tg/gifts/';
  let url = `${base}originals/5170250947678437525/Original.png`;
  if (found?.type === 'orig') {
    url = `${base}originals/${found.val}/Original.png`;
  } else if (found?.type === 'model') {
    url = `${base}models/${encodeURIComponent(found.val)}/png/Original.png`;
  }

  return `<div style="width:${size}px;height:${size}px;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(255,255,255,0.03);">
    <img src="${url}" alt="" style="width:100%;height:100%;object-fit:contain;" />
  </div>`;
}

// Объемный 3D открытый кейс со звездой и главным призом изнутри
function renderOpen3DCase(c) {
  const palettes = [
    ['#3b82f6', '#1d4ed8', '#172554', 'rgba(59,130,246,0.35)'],
    ['#10b981', '#047857', '#064e3b', 'rgba(16,185,129,0.35)'],
    ['#8b5cf6', '#6d28d9', '#2e1065', 'rgba(139,92,246,0.38)'],
    ['#f59e0b', '#b45309', '#451a03', 'rgba(245,158,11,0.38)'],
    ['#ec4899', '#be185d', '#500724', 'rgba(236,72,153,0.35)'],
    ['#06b6d4', '#0e7490', '#083344', 'rgba(6,182,212,0.35)']
  ];
  const [cLight, cMid, cDark, glow] = palettes[c.idx % palettes.length];
  // Берем самый ценный/характерный подарок или NFT из этого кейса для превью внутри крышки
  const featured = [...c.drops].reverse().find(d => d.type === 'nft' || d.type === 'gift') || c.drops[0];
  const prizeHtml = getItemArt(featured.name, featured.type, 34);

  return `
    <div style="position:relative;width:96px;height:78px;display:flex;align-items:center;justify-content:center;">
      <!-- Внутреннее свечение открытого кейса -->
      <div style="position:absolute;top:14px;width:62px;height:36px;border-radius:50%;background:${glow};filter:blur(8px);"></div>
      
      <!-- 3D открытая крышка и основание сейфа -->
      <svg width="92" height="74" viewBox="0 0 92 74" fill="none" style="position:relative;z-index:1;">
        <!-- Задняя стенка (внутренность бокса) -->
        <path d="M20 26L46 18L72 26V44L46 52L20 44V26Z" fill="#090d16"/>
        <!-- Откинутая 3D крышка назад-вверх -->
        <path d="M20 26L14 11L40 4L72 12L72 26L46 18L20 26Z" fill="${cMid}" stroke="${cLight}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M14 11L40 4L46 18L20 26L14 11Z" fill="${cLight}" opacity="0.55"/>
        <!-- Левая 3D грань основания -->
        <path d="M20 26L46 35V66L20 56V26Z" fill="${cDark}" stroke="${cLight}" stroke-width="1.5" stroke-linejoin="round"/>
        <!-- Правая 3D грань основания -->
        <path d="M72 26L46 35V66L72 56V26Z" fill="${cMid}" stroke="${cLight}" stroke-width="1.5" stroke-linejoin="round"/>
        <!-- Замок по центру ребра -->
        <polygon points="46,31 51,33.5 51,41 46,43.5 41,41 41,33.5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.5"/>
      </svg>

      <!-- Парящий 3D подарок / NFT изнутри кейса -->
      <div style="position:absolute;top:4px;left:22px;z-index:2;transform:rotate(-8deg);filter:drop-shadow(0 4px 6px rgba(0,0,0,0.65));">
        ${prizeHtml}
      </div>

      <!-- Парящая звезда Telegram справа -->
      <div style="position:absolute;top:12px;right:15px;z-index:3;transform:rotate(14deg);filter:drop-shadow(0 3px 5px rgba(0,0,0,0.7));">
        ${starImg(22)}
      </div>
    </div>
  `;
}
