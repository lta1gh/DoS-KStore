function productImage(p) {
  if (p.imageUrl) return `<img src="${p.imageUrl}" alt="${p.name}">`;
  const ch = p.name.charAt(0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><pattern id="p" width="30" height="30" patternUnits="userSpaceOnUse">
      <circle cx="15" cy="15" r="1" fill="#c8102e" opacity="0.35"/></pattern></defs>
    <rect width="400" height="300" fill="#0f0f0f"/>
    <rect width="400" height="300" fill="url(#p)"/>
    <text x="200" y="190" font-size="130" text-anchor="middle" fill="#c8102e"
          font-family="Georgia,serif">${ch}</text>
  </svg>`;
  return `<img src="data:image/svg+xml;utf8,${encodeURIComponent(svg)}" alt="${p.name}">`;
}

async function loadProducts() {
  const box = document.getElementById('products');
  try {
    const products = await api('/products');
    box.innerHTML = products.map(p => `
      <div class="product-card">
        <div class="product-image">${productImage(p)}</div>
        <div class="product-info">
          <div class="product-category">${p.category}</div>
          <div class="product-name">${p.name}</div>
          <div class="product-desc">${p.description}</div>
          <div class="product-footer">
            <span class="product-price">${money(p.price)}</span>
            <button class="btn" data-add="${p.id}">В корзину</button>
          </div>
        </div>
      </div>
    `).join('');
    box.querySelectorAll('[data-add]').forEach(btn => {
      btn.onclick = () => addToCart(parseInt(btn.dataset.add));
    });
  } catch (e) {
    box.innerHTML = `<div class="empty-state">Ошибка загрузки: ${e.message}</div>`;
  }
}

async function addToCart(productId) {
  if (!isLoggedIn()) {
    toast('Войдите, чтобы добавить в корзину', 'error');
    setTimeout(() => location.href = 'login.html', 1000);
    return;
  }
  try {
    await api('/cart', { method: 'POST', body: JSON.stringify({ productId, quantity: 1 }) });
    toast('Добавлено в корзину', 'success');
    refreshCartBadge();
  } catch (e) { toast(e.message, 'error'); }
}

loadProducts();