const GRAM_MASTER = '0:c743513a73b82936b6472c37d090f124455d18c78a7f41835a301f3a6f4c7d61';
let gramPriceUsd = 0.0045; // актуальный курс GRAM в USD (обновляется автоматически с tonapi.io)
let gramAutoTimer = null;

async function fetchGramRate() {
  try {
    const r = await fetch('https://' + 'tonapi.io/v2/rates?tokens=GRAM&currencies=usd');
    if (r.ok) {
      const j = await r.json();
      const p = Number(j?.rates?.GRAM?.prices?.USD || 0);
      if (p > 0) gramPriceUsd = p;
    }
  } catch (e) {}
}

function recalcCryptoTon() {
  const stars = Math.max(0, Number(document.getElementById('depCryptoStarsInput')?.value || 0));
  // 1 звезда = 0.015 USD -> переводим в GRAM по текущему курсу
  const usdNeed = stars * 0.015;
  const gramNeed = gramPriceUsd > 0 ? (usdNeed / gramPriceUsd) : (stars * 3.33);
  const el = document.getElementById('cryptoTonNeed');
  if (el) el.textContent = gramNeed.toFixed(2) + ' GRAM';
}

function stopTonAutoWatch() {
  if (gramAutoTimer) { clearInterval(gramAutoTimer); gramAutoTimer = null; }
}

function startTonAutoWatch() {
  stopTonAutoWatch();
  fetchGramRate().then(recalcCryptoTon);
  gramAutoTimer = setInterval(() => {
    const modal = document.getElementById('depositModal');
    const pane = document.getElementById('depCryptoPane');
    if (modal && !modal.classList.contains('hidden') && pane && !pane.classList.contains('hidden')) {
      verifyTonPayment(true);
    } else {
      stopTonAutoWatch();
    }
  }, 6000);
}

// 1. Пополнение через Telegram Stars: бот сразу присылает чек на точную введённую сумму звёзд
async function payWithStars() {
  const stars = Math.floor(Number(document.getElementById('depStarsInput')?.value || 0));
  if (!stars || stars < 1) return showToast('Введи количество звёзд');

  closeWalletModals();
  showToast('Открываем бота для оплаты чека на ' + stars + ' ⭐...');

  const botPayLink = 'https://' + 't.me/skebup_bot?start=pay_' + stars;
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(botPayLink);
  } else {
    window.open(botPayLink, '_blank');
  }
}

// 2. Автоматическая проверка входящих переводов GRAM на кошелёк TON
async function verifyTonPayment(silent = false) {
  const stars = Math.floor(Number(document.getElementById('depCryptoStarsInput')?.value || 0));
  const gramNeed = parseFloat(document.getElementById('cryptoTonNeed')?.textContent) || 0;
  if (!stars || gramNeed <= 0) return;

  const btn = document.getElementById('checkTonBtn');
  if (!silent && btn) { btn.disabled = true; btn.textContent = 'Проверяем перевод GRAM...'; }

  try {
    const url = 'https://' + 'tonapi.io/v2/accounts/' + TON_WALLET + '/jettons/history?limit=20';
    const res = await fetch(url);
    if (!res.ok) throw new Error('net');
    const j = await res.json();

    let credited = false;
    for (const ev of (j.events || [])) {
      const eventId = String(ev.event_id || '');
      if (!eventId) continue;

      for (const act of (ev.actions || [])) {
        if (act.type !== 'JettonTransfer' || !act.JettonTransfer) continue;
        const tr = act.JettonTransfer;
        const sym = String(tr.jetton?.symbol || '').toUpperCase();
        const decimals = Number(tr.jetton?.decimals || 9);
        const amountGram = Number(tr.amount || 0) / Math.pow(10, decimals);
        const comment = String(tr.comment || '');
        const isIncoming = String(tr.recipient?.address || '').length > 0 && String(tr.sender?.address || '') !== String(tr.recipient?.address || '');

        if (isIncoming && sym === 'GRAM' && amountGram >= gramNeed * 0.96 && comment.includes('skeb_' + tgUser.id)) {
          const { data: c } = await sb.rpc('credit_deposit', {
            p_tg_id: tgUser.id,
            p_stars: stars,
            p_tx_hash: eventId,
            p_ton: amountGram
          });
          if (c && c.user) {
            updateUserStatsUI(c.user);
            stopTonAutoWatch();
            closeWalletModals();
            showToast('Перевод GRAM зачислен! +' + stars + ' ⭐ на баланс');
            credited = true;
            break;
          }
        }
      }
      if (credited) break;
    }

    if (!credited && !silent) {
      showToast('Перевод GRAM пока не поступил. Авто-проверка зачислит ⭐ сама!');
    }
  } catch (e) {
    if (!silent) showToast('Ожидание сети TON, авто-проверка активна...');
  }

  if (!silent && btn) { btn.disabled = false; btn.textContent = 'Я оплатил • Проверить'; }
}
