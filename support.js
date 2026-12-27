let supCurrentTicket = null;
let supAdminCat = null;
let supAllOpenTickets = [];
let supRealtimeSub = null;

function isSupportAgent() {
  return (tgUser.username || '').toLowerCase() === 'baxwed';
}

function hideAllSupViews() {
  ['supUserSelect', 'supAdminCats', 'supAdminList', 'supChatView', 'supConfirmBar'].forEach(id => {
    document.getElementById(id)?.classList.add('hidden');
  });
  document.getElementById('supBackBtn')?.classList.add('hidden');
  document.getElementById('supCloseTicketBtn')?.classList.add('hidden');
}

async function openSupportWidget() {
  document.getElementById('supFabBtn').classList.add('hidden');
  document.getElementById('supMinPill').classList.add('hidden');
  document.getElementById('supWidget').classList.remove('hidden');
  initSupportRealtime();

  if (isSupportAgent()) {
    await showAdminCategories();
  } else {
    // Проверяем, есть ли у игрока незавершенное обращение
    const { data } = await sb
      .from('support_tickets')
      .select('*')
      .eq('tg_id', tgUser.id)
      .eq('status', 'open')
      .order('id', { ascending: false })
      .limit(1);

    if (data && data.length > 0) {
      supCurrentTicket = data[0];
      await openTicketChat(supCurrentTicket);
    } else {
      hideAllSupViews();
      document.getElementById('supHeaderTitle').textContent = 'Поддержка';
      document.getElementById('supUserSelect').classList.remove('hidden');
    }
  }
}

function minimizeSupportWidget() {
  document.getElementById('supWidget').classList.add('hidden');
  document.getElementById('supMinPill').classList.remove('hidden');
}

function restoreSupportWidget() {
  document.getElementById('supMinPill').classList.add('hidden');
  document.getElementById('supWidget').classList.remove('hidden');
}

function hideSupportWidget() {
  document.getElementById('supWidget').classList.add('hidden');
  document.getElementById('supMinPill').classList.add('hidden');
  document.getElementById('supFabBtn').classList.remove('hidden');
}

// --- ЛОГИКА ИГРОКА ---
async function startUserTicket(category) {
  const uname = tgUser.username || tgUser.first_name || String(tgUser.id);
  const { data, error } = await sb
    .from('support_tickets')
    .insert({ tg_id: tgUser.id, username: uname, category, status: 'open' })
    .select()
    .single();

  if (error || !data) return showToast('Не удалось создать обращение');
  supCurrentTicket = data;

  const welcomeText = category === 'bug'
    ? 'Опишите ошибку или баг, с которым вы столкнулись:'
    : 'Напишите ваше предложение по улучшению SkebUp:';

  await sb.from('support_messages').insert({
    ticket_id: data.id,
    sender_role: 'support',
    body: welcomeText
  });

  await openTicketChat(data);
}

// --- ЛОГИКА ПОДДЕРЖКИ (@baxwed) ---
async function showAdminCategories() {
  hideAllSupViews();
  supCurrentTicket = null;
  supAdminCat = null;
  document.getElementById('supHeaderTitle').textContent = 'Поддержка • Панель';
  document.getElementById('supAdminCats').classList.remove('hidden');

  const { data } = await sb
    .from('support_tickets')
    .select('*')
    .eq('status', 'open')
    .order('updated_at', { ascending: false });

  supAllOpenTickets = data || [];
  const bugs = supAllOpenTickets.filter(t => t.category === 'bug').length;
  const ideas = supAllOpenTickets.filter(t => t.category === 'idea').length;
  document.getElementById('cntBug').textContent = bugs;
  document.getElementById('cntIdea').textContent = ideas;
  updateAdminBadge(supAllOpenTickets.length);
}

function openAdminCategory(cat) {
  supAdminCat = cat;
  hideAllSupViews();
  document.getElementById('supBackBtn').classList.remove('hidden');
  document.getElementById('supHeaderTitle').textContent = cat === 'bug' ? 'Баги и ошибки' : 'Предложения';

  const listEl = document.getElementById('supAdminList');
  listEl.classList.remove('hidden');

  const filtered = supAllOpenTickets.filter(t => t.category === cat);
  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="sup-hint" style="text-align:center;margin-top:20px;">Нет активных обращений</div>';
    return;
  }

  listEl.innerHTML = filtered.map(t => {
    const label = t.username ? (t.username.startsWith('@') ? t.username : '@' + t.username) : `ID ${t.tg_id}`;
    return `
      <button type="button" class="sup-choice-btn" onclick="selectAdminTicket(${t.id})">
        <span>${label}</span>
        <span style="color:#60a5fa;font-size:11px;">Открыть ›</span>
      </button>
    `;
  }).join('');
}

function selectAdminTicket(ticketId) {
  const found = supAllOpenTickets.find(t => t.id === ticketId);
  if (found) openTicketChat(found);
}

function supGoBack() {
  if (supCurrentTicket && isSupportAgent()) {
    const cat = supCurrentTicket.category;
    supCurrentTicket = null;
    openAdminCategory(cat);
  } else if (isSupportAgent()) {
    showAdminCategories();
  }
}

// --- ОБЩИЙ ЧАТ И ЗАВЕРШЕНИЕ ---
async function openTicketChat(ticket) {
  supCurrentTicket = ticket;
  hideAllSupViews();
  document.getElementById('supChatView').classList.remove('hidden');

  if (isSupportAgent()) {
    document.getElementById('supBackBtn').classList.remove('hidden');
    document.getElementById('supCloseTicketBtn').classList.remove('hidden');
    const label = ticket.username ? (ticket.username.startsWith('@') ? ticket.username : '@' + ticket.username) : `ID ${ticket.tg_id}`;
    document.getElementById('supHeaderTitle').textContent = label;
  } else {
    document.getElementById('supHeaderTitle').textContent = ticket.category === 'bug' ? 'Поддержка • Баг' : 'Поддержка • Идея';
  }

  await loadTicketMessages(ticket.id);
}

async function loadTicketMessages(ticketId) {
  const { data } = await sb
    .from('support_messages')
    .select('*')
    .eq('ticket_id', ticketId)
    .order('id', { ascending: true });

  const box = document.getElementById('supMessagesBox');
  const myRole = isSupportAgent() ? 'support' : 'user';
  box.innerHTML = (data || []).map(m => `
    <div class="sup-msg ${m.sender_role === myRole ? 'mine' : 'theirs'}">${escapeHtml(m.body)}</div>
  `).join('');
  box.scrollTop = box.scrollHeight;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function sendSupportMsg(e) {
  e.preventDefault();
  if (!supCurrentTicket) return;
  const inp = document.getElementById('supMsgInput');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';

  const role = isSupportAgent() ? 'support' : 'user';
  await sb.from('support_messages').insert({
    ticket_id: supCurrentTicket.id,
    sender_role: role,
    body: text
  });
  await sb.from('support_tickets').update({ updated_at: new Date().toISOString() }).eq('id', supCurrentTicket.id);
  await loadTicketMessages(supCurrentTicket.id);
}

function askCloseTicket() {
  document.getElementById('supConfirmBar').classList.remove('hidden');
}

function cancelCloseTicket() {
  document.getElementById('supConfirmBar').classList.add('hidden');
}

async function confirmCloseTicket() {
  if (!supCurrentTicket) return;
  const tid = supCurrentTicket.id;
  await sb.from('support_tickets').update({ status: 'closed' }).eq('id', tid);
  cancelCloseTicket();
  showToast('Обращение завершено');
  await showAdminCategories();
}

function updateAdminBadge(count) {
  const b = document.getElementById('supFabBadge');
  if (!b) return;
  if (isSupportAgent() && count > 0) {
    b.textContent = count;
    b.classList.remove('hidden');
  } else {
    b.classList.add('hidden');
  }
}

function initSupportRealtime() {
  if (supRealtimeSub) return;
  supRealtimeSub = sb.channel('skebup-support-live')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages' }, payload => {
      if (supCurrentTicket && payload.new?.ticket_id === supCurrentTicket.id) {
        loadTicketMessages(supCurrentTicket.id);
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'support_tickets' }, payload => {
      if (supCurrentTicket && payload.new?.id === supCurrentTicket.id && payload.new?.status === 'closed') {
        supCurrentTicket = null;
        if (!isSupportAgent()) {
          showToast('Поддержка завершила обращение');
          openSupportWidget();
        }
      }
      if (isSupportAgent()) {
        sb.from('support_tickets').select('id').eq('status', 'open').then(({ data }) => {
          updateAdminBadge((data || []).length);
        });
      }
    })
    .subscribe();
}

setTimeout(() => {
  if (isSupportAgent()) {
    initSupportRealtime();
    sb.from('support_tickets').select('id').eq('status', 'open').then(({ data }) => {
      updateAdminBadge((data || []).length);
    });
  }
}, 1800);
