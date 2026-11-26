const STATUS_RU = {
  Created: 'Оформлен', Cancelled: 'Отменён',
  Collecting: 'Собирается', Collected: 'Собран', Purchased: 'Выкуплен'
};
const STATUS_LIST = ['Created','Cancelled','Collecting','Collected','Purchased'];
const PAYMENT_RU = { Cash: 'Наличные', Card: 'Карта' };

if (!isAdmin()) { location.href = 'index.html'; }

async function loadUsers() {
  const box = document.getElementById('users-list');
  box.innerHTML = '<div class="empty-state">Загрузка...</div>';
  try {
    const users = await api('/admin/users');
    box.innerHTML = users.map(u => `
      <div class="user-row">
        <span class="user-name">${u.username}</span>
        <span class="user-badge ${u.isAdmin ? '' : 'normal'}">${u.isAdmin ? 'Админ' : 'Пользователь'}</span>
        <span style="color:var(--dim);font-size:0.8rem;">${new Date(u.createdAt).toLocaleDateString('ru-RU')}</span>
        <button class="btn btn-danger" data-del="${u.id}">Удалить</button>
      </div>
    `).join('');

    box.querySelectorAll('[data-del]').forEach(b => {
      b.onclick = async () => {
        if (!confirm('Удалить пользователя?')) return;
        try {
          await api('/admin/users/' + b.dataset.del, { method: 'DELETE' });
          toast('Удалён', 'success');
          loadUsers();
        } catch (e) { toast(e.message, 'error'); }
      };
    });
  } catch (e) { box.innerHTML = `<div class="empty-state">${e.message}</div>`; }
}

document.getElementById('create-user').onclick = async () => {
  const username = document.getElementById('new-username').value.trim();
  const password = document.getElementById('new-password').value;
  const role = document.getElementById('new-role').value === 'true';
  try {
    await api('/admin/users', { method: 'POST', body: JSON.stringify({ username, password, isAdmin: role }) });
    toast('Пользователь создан', 'success');
    document.getElementById('new-username').value = '';
    document.getElementById('new-password').value = '';
    loadUsers();
  } catch (e) { toast(e.message, 'error'); }
};

const ordersModal = document.getElementById('orders-modal');
document.getElementById('open-orders').onclick = () => { ordersModal.classList.add('open'); loadOrdersWindow(); };
document.getElementById('close-orders').onclick = () => ordersModal.classList.remove('open');
ordersModal.onclick = (e) => { if (e.target === ordersModal) ordersModal.classList.remove('open'); };

async function loadOrdersWindow() {
  const box = document.getElementById('orders-window-body');
  box.innerHTML = '<div class="empty-state">Загрузка...</div>';
  try {
    const orders = await api('/admin/orders');
    if (!orders.length) { box.innerHTML = '<div class="empty-state">Заказов нет</div>'; return; }
    box.innerHTML = `
      <table class="orders-table">
        <thead>
          <tr><th>#</th><th>Дата</th><th>Клиент</th><th>Состав</th><th>Сумма</th><th>Оплата</th><th>Статус</th></tr>
        </thead>
        <tbody>
          ${orders.map(o => `
            <tr>
              <td>${o.id}</td>
              <td>${new Date(o.createdAt).toLocaleString('ru-RU')}</td>
              <td>${o.username}</td>
              <td>${o.items.map(i => `${i.name} × ${i.quantity}`).join('<br>')}</td>
              <td>${money(o.total)}</td>
              <td>${PAYMENT_RU[o.paymentMethod] || o.paymentMethod}</td>
              <td>
                <select data-order="${o.id}">
                  ${STATUS_LIST.map(s => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${STATUS_RU[s]}</option>`).join('')}
                </select>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    box.querySelectorAll('[data-order]').forEach(sel => {
      sel.onchange = async () => {
        try {
          await api(`/admin/orders/${sel.dataset.order}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: sel.value })
          });
          toast('Статус обновлён', 'success');
        } catch (e) { toast(e.message, 'error'); }
      };
    });
  } catch (e) { box.innerHTML = `<div class="empty-state">${e.message}</div>`; }
}

loadUsers();