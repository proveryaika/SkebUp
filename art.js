const GOLD_STAR_SVG = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" style="display:inline-block;vertical-align:middle;flex-shrink:0;"><defs><linearGradient id="tgStarG" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#FDE047"/><stop offset="0.5" stop-color="#F59E0B"/><stop offset="1" stop-color="#D97706"/></linearGradient></defs><path d="M12 1.8l3.05 6.45 7.1.95-5.18 4.95 1.28 7.05L12 17.85 5.75 21.2l1.28-7.05L1.85 9.2l7.1-.95L12 1.8z" fill="url(#tgStarG)" stroke="#FEF08A" stroke-width="0.8" stroke-linejoin="round"/></svg>`;

function starImg(size = 15) {
  return `<span class="c-star" style="width:${size}px;height:${size}px;display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;">${GOLD_STAR_SVG(size)}</span>`;
}

// Официальные ID и slug-имена реальных подарков и NFT Telegram (cdn.changes.tg + https://fragment.com)
const TG_REAL_MEDIA = {
  // Обычные подарки Telegram
  'сердце': { slug: 'heart', id: '5170145012310081615' },
  'мишка': { slug: 'bear', id: '5170233102089322756' },
  'подарок': { slug: 'giftbox', id: '5170250947678437525' },
  'роза': { slug: 'rose', id: '5168103777563050263' },
  'торт': { slug: 'cake', id: '5170144170496491616' },
  'букет': { slug: 'bouquet', id: '5170314324215857265' },
  'ракета': { slug: 'rocket', id: '5170564780938756245' },
  'кубок': { slug: 'trophy', id: '5168043875654172773' },
  'кольцо': { slug: 'ring', id: '5170690322832818290' },
  'алмаз': { slug: 'diamond', id: '5170521118301225164' },

  // Коллекционные NFT Telegram (Fragment / Changes.tg)
  'lol pop': { frag: 'lolpop-1', slug: 'LolPop' },
  'homemade cake': { frag: 'homemadecake-1', slug: 'HomemadeCake' },
  'cookie heart': { frag: 'cookieheart-1', slug: 'CookieHeart' },
  'b-day candle': { frag: 'bdaycandle-1', slug: 'BDayCandle' },
  'desk calendar': { frag: 'deskcalendar-1', slug: 'DeskCalendar' },
  'lunar snake': { frag: 'lunarsnake-1', slug: 'LunarSnake' },
  'star notepad': { frag: 'starnotepad-1', slug: 'StarNotepad' },
  'skull flower': { frag: 'skullflower-1', slug: 'SkullFlower' },
  'vintage cigar': { frag: 'vintagecigar-1', slug: 'VintageCigar' },
  'magic potion': { frag: 'magicpotion-1', slug: 'MagicPotion' },
  'signet ring': { frag: 'signetring-1', slug: 'SignetRing' },
  'swiss watch': { frag: 'swisswatch-1', slug: 'SwissWatch' },
  'astral shard': { frag: 'astralshard-1', slug: 'AstralShard' },
  'precious peach': { frag: 'preciouspeach-1', slug: 'PreciousPeach' },
  'durov cap': { frag: 'durovscap-1', slug: 'DurovsCap' },
  'plush pepe': { frag: 'plushpepe-1', slug: 'PlushPepe' }
};

function getItemArt(name, type = 'gift', size = 42) {
  const n = String(name || '').toLowerCase();
  if (type === 'stars' || n.includes('stars')) return starImg(size);

  let found = null;
  for (const key of Object.keys(TG_REAL_MEDIA)) {
    if (n.includes(key)) { found = TG_REAL_MEDIA[key]; break; }
  }

  const h1 = 'https://' + 'https://fragment.com';
  const h2 = 'https://' + 'cdn.changes.tg/gifts/originals/';
  const h3 = 'https://' + 'cdn.changes.tg/gifts/models/';

  let primaryUrl = '';
  let fallbackUrl = '';

  if (found?.frag) {
    primaryUrl = `${h1}${found.frag}.medium.jpg`;
    fallbackUrl = `${h3}${encodeURIComponent(found.slug)}/png/Original.png`;
  } else if (found?.id) {
    primaryUrl = `${h2}${found.id}/Original.png`;
    fallbackUrl = `${h1}lolpop-1.medium.jpg`;
  } else {
    primaryUrl = `${h2}5170250947678437525/Original.png`;
    fallbackUrl = primaryUrl;
  }

  return `<div style="width:${size}px;height:${size}px;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(255,255,255,0.03);">
    <img src="${primaryUrl}" alt="${name}" style="width:100%;height:100%;object-fit:contain;" onerror="if(this.src!=='${fallbackUrl}'){this.src='${fallbackUrl}';}" />
  </div>`;
}
