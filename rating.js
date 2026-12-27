async function loadRating() {
  const listEl = document.getElementById('ratingList');
  if (!listEl) return;
  listEl.innerHTML = '<div class="inv-empty">Загрузка рейтинга...</div>';

  const { data, error } = await sb.rpc('get_top_rich');
  if (error || !Array.isArray(data) || data.length === 0) {
    listEl.innerHTML = '<div class="inv-empty">Рейтинг пока пуст</div>';
    return;
  }

  listEl.innerHTML = data.map((u, idx) => {
    const rank = idx + 1;
    const topCls = rank <= 3 ? `top-${rank}` : '';
    const nick = u.username ? `@${u.username}` : (u.first_name || `ID ${u.tg_id}`);
    const bal = Number(u.balance || 0).toFixed(2);
    const dep = Number(u.total_deposited || 0).toFixed(2);
    return `
      <div class="rate-card ${topCls}">
        <div class="rate-left">
          <div class="rate-rank">#${rank}</div>
          <div class="rate-user-info">
            <div class="rate-nick">${nick}</div>
            <div class="rate-dep">Пополнено: ${dep} ${starImg(11)}</div>
          </div>
        </div>
        <div class="rate-bal">${bal} ${starImg(14)}</div>
      </div>
    `;
  }).join('');
}
