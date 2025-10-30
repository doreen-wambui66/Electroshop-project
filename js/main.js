// =============================
// ELECTROSHOP FUNCTIONAL JAVASCRIPT
// Handles Cart, Checkout, Search, Filters, Modals
// Currency: Kenyan Shillings (KES)
// =============================

document.addEventListener("DOMContentLoaded", () => {

  // =========================
  // GLOBAL ELEMENTS
  // =========================
  const addToCartBtns = document.querySelectorAll(".add-to-cart");
  const cartCountEl = document.querySelector(".cart-count") || document.querySelector("#cart-count");
  const productCards = document.querySelectorAll(".product-card");
  const searchInput = document.querySelector("#search-input") || document.querySelector(".search-input");
  const priceRange = document.querySelector("#priceRange");
  const priceValue = document.querySelector("#priceValue");
  const categoryFilters = document.querySelectorAll(".filter-category");
  const brandFilter = document.querySelector("#brandFilter");
  const colorFilters = document.querySelectorAll(".color");
  const sortBySelect = document.querySelector("#sortBy");
  const modal = document.querySelector("#product-modal");
  
  let selectedColor = null;

  // =========================
  // AUTHENTICATION CHECK
  // =========================
  function checkAuthentication() {
    // Check both sessionStorage and localStorage for "Remember me" functionality
    const sessionUser = sessionStorage.getItem('es_logged_in_user');
    const localUser = localStorage.getItem('es_logged_in_user');
    return sessionUser !== null || localUser !== null;
  }

  function getLoggedInUser() {
    const sessionUser = sessionStorage.getItem('es_logged_in_user');
    const localUser = localStorage.getItem('es_logged_in_user');
    return sessionUser || localUser;
  }

  function redirectToLogin() {
    alert('Please login or create an account to continue shopping.');
    window.location.href = 'login.html';
  }

  // Update header based on auth status
  function updateAuthUI() {
    const authLinks = document.querySelector('.auth-links');
    const loggedInUserData = getLoggedInUser();
    
    if (authLinks && loggedInUserData) {
      try {
        const user = JSON.parse(loggedInUserData);
        authLinks.innerHTML = `
          <span style="color: white; margin-right: 1rem;">Hello, ${user.name.split(' ')[0]}</span>
          <a href="#" class="btn-small" id="logoutBtn">Logout</a>
        `;
        
        // Add logout handler
        document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
          e.preventDefault();
          
          // Clear all auth and cart data
          sessionStorage.removeItem('es_logged_in_user');
          sessionStorage.removeItem('es_token');
          sessionStorage.removeItem('cart');
          sessionStorage.removeItem('credits');
          localStorage.removeItem('es_logged_in_user');
          localStorage.removeItem('es_token');
          
          alert('Logged out successfully!');
          window.location.href = 'index.html';
        });
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }

  updateAuthUI();

  // =========================
  // STATE MANAGEMENT
  // =========================
  let cart = [];
  let credits = 500000; // KES 500,000

  // Initialize state from sessionStorage
  try {
    const savedCart = sessionStorage.getItem("cart");
    const savedCredits = sessionStorage.getItem("credits");
    
    if (savedCart) cart = JSON.parse(savedCart);
    if (savedCredits) credits = parseInt(savedCredits);
  } catch (error) {
    console.error("Error loading saved state:", error);
    cart = [];
    credits = 500000;
  }

  function saveState() {
    try {
      sessionStorage.setItem("cart", JSON.stringify(cart));
      sessionStorage.setItem("credits", credits.toString());
    } catch (error) {
      console.error("Error saving state:", error);
    }
  }

  // =========================
  // UTILITY FUNCTIONS
  // =========================
  function formatPrice(num) {
    return `KSh ${num.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountEl) cartCountEl.textContent = totalItems;
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #1a1a2e;
      color: white;
      padding: 1rem 1.5rem;
      border-radius: 5px;
      box-shadow: 0 5px 15px rgba(0,0,0,0.3);
      z-index: 10000;
      opacity: 0;
      transition: opacity 0.3s;
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.style.opacity = '1', 50);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // =========================
  // INITIALIZATION
  // =========================
  updateCartCount();
  const creditBalanceEl = document.querySelector("#credit-balance");
  if (creditBalanceEl) creditBalanceEl.textContent = formatPrice(credits);

  // =========================
  // ADD TO CART - REQUIRES AUTH
  // =========================
  addToCartBtns.forEach(btn => {
    btn.addEventListener("click", e => {
      e.preventDefault();
      
      // Check authentication first
      if (!checkAuthentication()) {
        redirectToLogin();
        return;
      }
      
      const card = e.target.closest(".product-card") || e.target.closest(".product");
      if (!card) {
        console.error("Product card not found");
        return;
      }

      const nameEl = card.querySelector("h3") || card.querySelector(".product-name");
      const priceEl = card.querySelector(".price") || card.querySelector(".product-price");
      const imageEl = card.querySelector("img");
      const descEl = card.querySelector(".desc");

      const name = nameEl?.textContent?.trim() || "Unnamed Product";
      
      // Extract the current price (ignoring old-price in span)
      let price = 0;
      if (priceEl?.dataset?.value) {
        price = parseFloat(priceEl.dataset.value);
      } else if (priceEl) {
        const priceClone = priceEl.cloneNode(true);
        const oldPriceSpans = priceClone.querySelectorAll('.old-price, del, strike, s');
        oldPriceSpans.forEach(span => span.remove());
        
        const priceText = priceClone.textContent.trim();
        const match = priceText.match(/[\d,]+/);
        if (match) {
          price = parseFloat(match[0].replace(/,/g, ""));
        }
      }
      price = price || 0;
      const image = imageEl?.src || "";
      const desc = descEl?.textContent?.trim() || "";

      if (price <= 0) {
        showToast("Invalid product price");
        return;
      }

      const existing = cart.find(item => item.name === name);
      if (existing) {
        existing.quantity++;
      } else {
        cart.push({ name, price, image, desc, quantity: 1 });
      }

      saveState();
      updateCartCount();
      showToast(`${name} added to cart`);
    });
  });

  // =========================
  // CART PAGE LOGIC
  // =========================
  const isCartPage = window.location.pathname.includes("cart.html") || document.getElementById("cart-items");
  
  if (isCartPage) {
    // Check authentication on cart page
    if (!checkAuthentication()) {
      redirectToLogin();
      return;
    }

    const cartTable = document.getElementById("cart-items");
    const subtotalEl = document.getElementById("subtotal");
    const totalEl = document.getElementById("total");
    const shippingEl = document.getElementById("shipping");
    const discountEl = document.getElementById("discount");
    const checkoutBtn = document.querySelector(".btn-checkout");
    const couponBtn = document.querySelector("#apply-coupon");
    const shipping = 500; // KES 500
    let discountAmount = 0;

    function renderCart() {
      if (!cartTable) return;
      
      cartTable.innerHTML = "";
      let subtotal = 0;

      if (cart.length === 0) {
        cartTable.innerHTML = `<tr><td colspan="5" style="text-align:center;">Your cart is empty.</td></tr>`;
        if (subtotalEl) subtotalEl.textContent = formatPrice(0);
        if (totalEl) totalEl.textContent = formatPrice(0);
        return;
      }

      cart.forEach((item, i) => {
        const totalItem = item.price * item.quantity;
        subtotal += totalItem;

        const row = document.createElement("tr");
        row.innerHTML = `
          <td><img src="${item.image}" width="50" height="50" alt="${item.name}"> ${item.name}</td>
          <td>${formatPrice(item.price)}</td>
          <td><input type="number" class="qty-input" value="${item.quantity}" min="1" data-index="${i}"></td>
          <td>${formatPrice(totalItem)}</td>
          <td><button class="remove-btn" data-index="${i}">🗑️</button></td>
        `;
        cartTable.appendChild(row);
      });

      if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
      if (shippingEl) shippingEl.textContent = formatPrice(shipping);
      
      const total = subtotal + shipping - discountAmount;
      if (totalEl) totalEl.textContent = formatPrice(total);
    }

    // Update quantity
    cartTable?.addEventListener("input", e => {
      if (!e.target.classList.contains("qty-input")) return;
      
      const index = parseInt(e.target.dataset.index);
      const newQty = Math.max(1, parseInt(e.target.value) || 1);
      
      if (index >= 0 && index < cart.length) {
        cart[index].quantity = newQty;
        saveState();
        renderCart();
        updateCartCount();
      }
    });

    // Remove item
    cartTable?.addEventListener("click", e => {
      if (!e.target.closest(".remove-btn")) return;
      
      const index = parseInt(e.target.closest(".remove-btn").dataset.index);
      
      if (index >= 0 && index < cart.length) {
        const itemName = cart[index].name;
        cart.splice(index, 1);
        saveState();
        renderCart();
        updateCartCount();
        showToast(`${itemName} removed from cart`);
      }
    });

    // Apply coupon
    couponBtn?.addEventListener("click", () => {
      const couponInput = document.querySelector("#coupon-code");
      const code = couponInput?.value.trim().toUpperCase();
      
      if (!code) {
        showToast("Please enter a coupon code");
        return;
      }
      
      if (code === "ELECTRO10") {
        const subtotalText = subtotalEl?.textContent.replace(/[^0-9.]/g, "") || "0";
        const subtotal = parseFloat(subtotalText);
        discountAmount = Math.floor(subtotal * 0.1);
        
        if (discountEl) {
          discountEl.textContent = formatPrice(discountAmount);
          discountEl.dataset.value = discountAmount.toString();
        }
        
        showToast("10% discount applied!");
        renderCart();
      } else {
        showToast("Invalid coupon code");
      }
    });

    // Proceed to checkout
    checkoutBtn?.addEventListener("click", () => {
      if (cart.length === 0) {
        showToast("Your cart is empty!");
        return;
      }
      window.location.href = "checkout.html";
    });

    renderCart();
  }

  // =========================
  // CHECKOUT PAGE
  // =========================
  const isCheckoutPage = window.location.pathname.includes("checkout.html") || document.getElementById("checkout-items");
  
  if (isCheckoutPage) {
    // Check authentication on checkout page
    if (!checkAuthentication()) {
      redirectToLogin();
      return;
    }

    const checkoutItems = document.getElementById("checkout-items");
    const totalEl = document.getElementById("checkout-total");
    const payBtn = document.getElementById("pay-btn");
    let total = 0;

    function renderCheckout() {
      if (!checkoutItems) return;
      
      checkoutItems.innerHTML = "";
      total = 0;

      if (cart.length === 0) {
        checkoutItems.innerHTML = "<p>Your cart is empty.</p>";
        if (totalEl) totalEl.textContent = formatPrice(0);
        return;
      }

      cart.forEach(item => {
        const subtotal = item.price * item.quantity;
        total += subtotal;
        
        const line = document.createElement("div");
        line.textContent = `${item.name} × ${item.quantity} = ${formatPrice(subtotal)}`;
        checkoutItems.appendChild(line);
      });

      if (totalEl) totalEl.textContent = formatPrice(total);
    }

    payBtn?.addEventListener("click", () => {
      if (cart.length === 0) {
        showToast("Your cart is empty!");
        return;
      }
      
      if (total > credits) {
        showToast(`Insufficient credits! You need ${formatPrice(total - credits)} more.`);
        return;
      }
      
      credits -= total;
      const purchasedItems = cart.length;
      cart = [];
      saveState();
      updateCartCount();
      
      if (creditBalanceEl) creditBalanceEl.textContent = formatPrice(credits);
      showToast(`Payment successful! ${purchasedItems} item(s) purchased.`);
      
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1200);
    });

    renderCheckout();
  }

  // =========================
  // SEARCH & FILTER
  // =========================
  function applyFilters() {
    if (productCards.length === 0) return;

    const query = searchInput?.value.toLowerCase().trim() || "";
    const maxPrice = parseFloat(priceRange?.value || Infinity);
    const selectedBrand = brandFilter?.value?.toLowerCase() || "all";
    const selectedCategories = [...categoryFilters]
      .filter(c => c.checked)
      .map(c => c.value.toLowerCase());

    let visibleProducts = [];

    productCards.forEach(card => {
      const nameEl = card.querySelector("h3");
      const priceEl = card.querySelector(".price");
      
      const name = nameEl?.textContent.toLowerCase() || "";
      
      // Extract current price only (ignore old-price)
      let price = 0;
      if (priceEl) {
        const priceClone = priceEl.cloneNode(true);
        const oldPriceSpans = priceClone.querySelectorAll('.old-price, del, strike, s');
        oldPriceSpans.forEach(span => span.remove());
        const priceText = priceClone.textContent.trim();
        const match = priceText.match(/[\d,]+/);
        if (match) {
          price = parseFloat(match[0].replace(/,/g, ""));
        }
      }
      
      const category = (card.dataset.category || "").toLowerCase();
      const brand = (card.dataset.brand || "").toLowerCase();
      const color = (card.dataset.color || "").toLowerCase();

      const matchSearch = !query || name.includes(query);
      const matchCategory = selectedCategories.length === 0 || selectedCategories.includes(category);
      const matchPrice = price <= maxPrice;
      const matchBrand = selectedBrand === "all" || brand === selectedBrand;
      const matchColor = !selectedColor || color === selectedColor;

      const shouldShow = matchSearch && matchCategory && matchPrice && matchBrand && matchColor;
      card.style.display = shouldShow ? "block" : "none";
      
      if (shouldShow) {
        visibleProducts.push({ card, price, name });
      }
    });

    // Apply sorting
    if (sortBySelect && visibleProducts.length > 0) {
      const sortValue = sortBySelect.value;
      const productGrid = document.getElementById("product-list");
      
      if (sortValue !== "default" && productGrid) {
        if (sortValue === "price-low") {
          visibleProducts.sort((a, b) => a.price - b.price);
        } else if (sortValue === "price-high") {
          visibleProducts.sort((a, b) => b.price - a.price);
        } else if (sortValue === "rating") {
          visibleProducts.sort((a, b) => {
            const ratingA = (a.card.querySelector(".rating")?.textContent.match(/★/g) || []).length;
            const ratingB = (b.card.querySelector(".rating")?.textContent.match(/★/g) || []).length;
            return ratingB - ratingA;
          });
        } else if (sortValue === "newest") {
          visibleProducts.reverse();
        }
        
        visibleProducts.forEach(item => {
          productGrid.appendChild(item.card);
        });
      }
    }

    // Show/hide "no results" message
    const productGrid = document.getElementById("product-list");
    if (productGrid) {
      let emptyMsg = document.getElementById("no-results-msg");
      
      if (visibleProducts.length === 0) {
        if (!emptyMsg) {
          emptyMsg = document.createElement("p");
          emptyMsg.id = "no-results-msg";
          emptyMsg.style.cssText = "text-align: center; margin-top: 20px; color: #777; grid-column: 1 / -1;";
          productGrid.appendChild(emptyMsg);
        }
        emptyMsg.textContent = "No products match your search or filters.";
      } else if (emptyMsg) {
        emptyMsg.remove();
      }
    }
  }

  // Attach filter listeners
  searchInput?.addEventListener("input", applyFilters);
  searchInput?.addEventListener("keyup", applyFilters);
  
  priceRange?.addEventListener("input", e => {
    if (priceValue) priceValue.textContent = formatPrice(parseFloat(e.target.value));
    applyFilters();
  });
  
  categoryFilters.forEach(filter => filter.addEventListener("change", applyFilters));
  brandFilter?.addEventListener("change", applyFilters);
  sortBySelect?.addEventListener("change", applyFilters);

  // Color filter
  colorFilters.forEach(colorBtn => {
    colorBtn.addEventListener("click", () => {
      const color = colorBtn.dataset.color;
      
      if (selectedColor === color) {
        selectedColor = null;
        colorBtn.classList.remove("active");
      } else {
        colorFilters.forEach(c => c.classList.remove("active"));
        selectedColor = color;
        colorBtn.classList.add("active");
      }
      
      applyFilters();
    });
  });

  // Initialize price range display on page load
  if (priceRange && priceValue) {
    priceValue.textContent = formatPrice(parseFloat(priceRange.value));
  }

   
  // =========================
  // PRODUCT MODAL
  // =========================
  if (modal) {
    const modalImg = document.querySelector("#modal-img");
    const modalName = document.querySelector("#modal-name");
    const modalDesc = document.querySelector("#modal-description");
    const modalPrice = document.querySelector("#modal-price");
    const closeModalBtn = document.querySelector(".close-modal");

    document.body.addEventListener("click", e => {
      if (e.target.closest(".view-details")) {
        const card = e.target.closest(".product-card");
        if (!card) return;
        
        const imgEl = card.querySelector("img");
        const nameEl = card.querySelector("h3");
        const priceEl = card.querySelector(".price");
        const descEl = card.querySelector(".desc");
        
        if (modalImg && imgEl) modalImg.src = imgEl.src;
        if (modalName && nameEl) modalName.textContent = nameEl.textContent;
        if (modalPrice && priceEl) modalPrice.textContent = priceEl.textContent;
        if (modalDesc && descEl) {
          modalDesc.textContent = descEl.textContent;
        } else if (modalDesc) {
          modalDesc.textContent = "High-quality product with great performance.";
        }
        
        modal.style.display = "block";
      }
    });

    closeModalBtn?.addEventListener("click", () => {
      modal.style.display = "none";
    });

    window.addEventListener("click", e => {
      if (e.target === modal) {
        modal.style.display = "none";
      }
    });
  }
});