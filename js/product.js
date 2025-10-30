// products.js

document.addEventListener('DOMContentLoaded', async () => {
    const productContainer = document.querySelector('.grid');
    if (!productContainer) return;
  
    const products = await fetch('../data/products.json').then(r => r.json());
    renderProducts(products, productContainer);
  });
  
  function renderProducts(products, container) {
    container.innerHTML = '';
    products.forEach(p => {
      const card = document.createElement('div');
      card.classList.add('product');
      card.innerHTML = `
        <img src="${p.image}" alt="${p.name}">
        <h3>${p.name}</h3>
        <p>$${p.price}</p>
        <button class="btn" onclick="addToCart(${p.id})">Add to Cart</button>
      `;
      container.appendChild(card);
    });
  }
  
  function addToCart(id) {
    const cart = getFromStorage('cart');
    const products = getFromStorage('products') || [];
    const product = products.find(p => p.id === id);
    if (!product) return showToast('Product not found', 'error');
  
    const existing = cart.find(c => c.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ ...product, qty: 1 });
    saveToStorage('cart', cart);
    showToast('Added to cart');
  }
  