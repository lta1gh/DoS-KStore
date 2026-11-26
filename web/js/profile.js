const STATUS_RU = {
  Created: 'Оформлен',
  Cancelled: 'Отменён',
  Collecting: 'Собирается',
  Collected: 'Собран',
  Purchased: 'Выкуплен'
};
const PAYMENT_RU = { Cash: 'Наличные', Card: 'Карта' };

async function loadOrders() {
  if (!isLoggedIn()) { location.href = 'login.html'; return; }
  const box = document.getElementById('orders');
  box.innerHTML = '<div class="empty-state">Загрузка...</div>';
  try {
    const orders = await api('/orders');
    if (!orders.length) {
      box.innerHTML = '<div class="empty-state">Заказов ещё нет. <a href="index.html" style="color:var(--red-2)">Перейти к покупкам</a></div>';
      return;
    }
    box.innerHTML = orders.map(o => `
      <div class="order-card">
        <div class="order-head">
          <div>
            <div class="order-id">Заказ #${o.id}</div>
            <div class="order-date">${new Date(o.createdAt).toLocaleString('ru-RU')}</div>
          </div>
          <span class="order-status status-${o.status}">${STATUS_RU[o.status] || o.status}</span>
        </div>
        <ul class="order-items">
          ${o.items.map(i => `<li><span>${i.name} × ${i.quantity}</span><span>${money(i.price * i.quantity)}</span></li>`).join('')}
        </ul>
        <div class="order-total">Итого: ${money(o.total)}</div>
        <div style="color:var(--dim);font-size:0.8rem;margin-top:0.5rem;">Оплата: ${PAYMENT_RU[o.paymentMethod] || o.paymentMethod}</div>
      </div>
    `).join('');
  } catch (e) { box.innerHTML = `<div class="empty-state">${e.message}</div>`; }
}
loadOrders();