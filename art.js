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

// Объемный 3D бронированный кейс с откидной крышкой и призом внутри
function renderOpen3DCase(c) {
  const themes = [
    { body:'#1e293b', side:'#0f172a', rim:'#3b82f6', glow:'rgba(59,130,246,0.5)' },
    { body:'#064e3b', side:'#022c22', rim:'#10b981', glow:'rgba(16,185,129,0.5)' },
    { body:'#3b0764', side:'#1e0536', rim:'#a855f7', glow:'rgba(168,85,247,0.55)' },
    { body:'#451a03', side:'#270e02', rim:'#f59e0b', glow:'rgba(245,158,11,0.55)' },
    { body:'#500724', side:'#2a0412', rim:'#f43f5e', glow:'rgba(244,63,94,0.5)' },
    { body:'#164e63', side:'#082f49', rim:'#06b6d4', glow:'rgba(6,182,212,0.5)' }
  ];
  const t = themes[c.idx % themes.length];
  const featured = [...c.drops].reverse().find(d => d.type === 'nft' || d.type === 'gift') || c.drops[0];
  const prizeHtml = getItemArt(featured.name, featured.type, 36);

  return `
    <div style="position:relative;width:104px;height:84px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;top:14px;width:72px;height:38px;border-radius:50%;background:${t.glow};filter:blur(10px);"></div>
      <svg width="102" height="82" viewBox="0 0 102 82" fill="none" style="position:relative;z-index:1;">
        <!-- Внутренний отсек открытого кейса -->
        <polygon points="18,34 51,23 84,34 84,52 51,63 18,52" fill="#050811"/>
        <!-- Откинутая верхняя крышка кейса с ребрами жесткости -->
        <polygon points="18,34 11,14 44,4 84,15 84,34 51,23" fill="${t.body}" stroke="${t.rim}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="11,14 44,4 51,23 18,34" fill="${t.rim}" opacity="0.32"/>
        <line x1="28" y1="9" x2="34" y2="28" stroke="${t.rim}" stroke-width="1.4" opacity="0.7"/>
        <line x1="62" y1="9" x2="67" y2="28" stroke="${t.rim}" stroke-width="1.4" opacity="0.7"/>
        <!-- Левая 3D стенка корпуса -->
        <polygon points="18,34 51,46 51,76 18,63" fill="${t.side}" stroke="${t.rim}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Правая 3D стенка корпуса -->
        <polygon points="84,34 51,46 51,76 84,63" fill="${t.body}" stroke="${t.rim}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Металлические угловые накладки и ребра -->
        <polyline points="18,41 25,43.5 25,36.5" stroke="#cbd5e1" stroke-width="1.6" fill="none"/>
        <polyline points="84,41 77,43.5 77,36.5" stroke="#cbd5e1" stroke-width="1.6" fill="none"/>
        <polyline points="18,56 25,58.5 25,65.5" stroke="#cbd5e1" stroke-width="1.6" fill="none"/>
        <polyline points="84,56 77,58.5 77,65.5" stroke="#cbd5e1" stroke-width="1.6" fill="none"/>
        <!-- Центральный кодовый замок кейса -->
        <rect x="45" y="41" width="12" height="12" rx="3" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/>
        <circle cx="51" cy="47" r="2.2" fill="#fbbf24"/>
      </svg>
      <div style="position:absolute;top:2px;left:24px;z-index:2;transform:rotate(-7deg);filter:drop-shadow(0 5px 7px rgba(0,0,0,0.75));">${prizeHtml}</div>
      <div style="position:absolute;top:11px;right:15px;z-index:3;transform:rotate(14deg);filter:drop-shadow(0 3px 6px rgba(0,0,0,0.8));">${starImg(23)}</div>
    </div>
  `;
}