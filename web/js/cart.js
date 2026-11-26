const cartModal = document.getElementById('cart-modal');
const checkoutModal = document.getElementById('checkout-modal');

document.querySelectorAll('[data-close]').forEach(b => {
  b.onclick = () => b.closest('.modal-overlay').classList.remove('open');
});

document.getElementById('cart-open').onclick = async () => {
  if (!isLoggedIn()) { location.href = 'login.html'; return; }
  await renderCart();
  cartModal.classList.add('open');
};

async function renderCart() {
  const box = document.getElementById('cart-body');
  box.innerHTML = '<div class="empty-state">Загрузка...</div>';
  try {
    const items = await api('/cart');
    if (!items.length) {
      box.innerHTML = '<div class="empty-state">Корзина пуста</div>';
      return;
    }
    // ВАЖНО: api возвращает camelCase — id, quantity, product.price
    const total = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
    box.innerHTML = items.map(i => `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="name">${i.product.name}</div>
          <div class="price">${money(i.product.price)}</div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" data-qty="${i.id}" data-d="-1">−</button>
          <span class="qty-value">${i.quantity}</span>
          <button class="qty-btn" data-qty="${i.id}" data-d="1">+</button>
          <button class="qty-btn" data-rm="${i.id}" title="Удалить">×</button>
        </div>
      </div>
    `).join('') + `
      <div class="cart-total"><span>Итого</span><span>${money(total)}</span></div>
      <button class="btn btn-primary" id="go-checkout" style="width:100%;margin-top:1rem;">Оформить заказ</button>
    `;

    box.querySelectorAll('[data-qty]').forEach(b => {
      b.onclick = async () => {
        const id = b.dataset.qty, d = parseInt(b.dataset.d);
        const item = items.find(x => String(x.id) === String(id));
        await api(`/cart/${id}`, { method: 'PUT', body: JSON.stringify({ quantity: item.quantity + d }) });
        await renderCart();
        refreshCartBadge();
      };
    });
    box.querySelectorAll('[data-rm]').forEach(b => {
      b.onclick = async () => {
        await api(`/cart/${b.dataset.rm}`, { method: 'DELETE' });
        await renderCart();
        refreshCartBadge();
      };
    });
    document.getElementById('go-checkout').onclick = () => {
      cartModal.classList.remove('open');
      checkoutModal.classList.add('open');
    };
  } catch (e) {
    box.innerHTML = `<div class="empty-state">${e.message}</div>`;
  }
}

document.getElementById('confirm-checkout').onclick = async () => {
  const pm = document.getElementById('payment-method').value;
  try {
    const res = await api('/orders/checkout', { method: 'POST', body: JSON.stringify({ paymentMethod: pm }) });
    toast(`Заказ #${res.id} оформлен`, 'success'); // было res.Id
    checkoutModal.classList.remove('open');
    refreshCartBadge();
    setTimeout(() => location.href = 'profile.html', 1200);
  } catch (e) { toast(e.message, 'error'); }
};