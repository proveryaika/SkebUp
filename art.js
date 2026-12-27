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
