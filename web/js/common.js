function updateHeader() {
  document.body.classList.toggle('logged-in', isLoggedIn());
  document.body.classList.toggle('is-admin', isAdmin());

  const u = document.getElementById('header-username');
  if (u) u.textContent = getUsername();

  const logout = document.getElementById('logout-btn');
  if (logout) logout.onclick = () => {
    clearAuth();
    location.href = 'index.html';
  };
}

function toast(msg, type = 'success') {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3000);
}

// Подсчёт корзины в шапке
async function refreshCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  if (!isLoggedIn()) { badge.textContent = '0'; return; }
  try {
    const items = await api('/cart');
    const count = items.reduce((s, i) => s + i.quantity, 0); // было i.Quantity
    badge.textContent = count;
  } catch { badge.textContent = '0'; }
}

document.addEventListener('DOMContentLoaded', () => {
  updateHeader();
  refreshCartBadge();
});