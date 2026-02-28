// =======================================================
// AROME THEME - product.js (FULL FINAL VERSION)
// Works with script.js single cart system
// =======================================================

function getQueryParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

function renderStars(rating) {
  const full = Math.round(rating);
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<i class="fa-star ${i <= full ? "fa-solid" : "fa-regular"}"></i>`;
  }
  return html;
}

function setActive(el, selector, activeClass) {
  document.querySelectorAll(selector).forEach(x => x.classList.remove(activeClass));
  el.classList.add(activeClass);
}

document.addEventListener("DOMContentLoaded", function () {
  const id = getQueryParam("id");

  if (!id || !window.PRODUCTS) {
    document.body.innerHTML = "<h2 style='padding:40px'>Product not found!</h2>";
    return;
  }

  const product = window.PRODUCTS.find(p => String(p.id) === String(id));
  if (!product) {
    document.body.innerHTML = "<h2 style='padding:40px'>Product not found!</h2>";
    return;
  }

  // ✅ Ensure cart system loaded
  if (!window.AromeCart || !window.AromeCart.getCart) {
    console.warn("AromeCart not found! Make sure script.js is loaded before product.js");
  }

  // =========================
  // Basic Info
  // =========================
  document.getElementById("pdTitle").textContent = product.title;
  document.getElementById("pdSku").innerHTML = `<strong>Sku:</strong> ${product.sku}`;

  document.getElementById("pdRating").innerHTML = `
    <div class="stars">${renderStars(product.rating)}</div>
    <span class="review_count">(${product.reviews})</span>
  `;

  document.getElementById("pdPrice").innerHTML = `
    <span class="new_price">${money(product.price)}</span>
    ${product.oldPrice ? `<span class="old_price">${money(product.oldPrice)}</span>` : ""}
    ${product.oldPrice ? `<span class="badge_sale">SALE</span>` : ""}
    ${product.oldPrice ? `<span class="badge_off">${Math.round((1 - product.price / product.oldPrice) * 100)}%</span>` : ""}
  `;

  document.getElementById("pdStock").innerHTML = product.stock > 0
    ? `<span class="in_stock">Only <strong>${product.stock}</strong> items in stock!</span>`
    : `<span class="out_stock">Out of stock</span>`;

  document.getElementById("pdBreadcrumb").innerHTML = `
    <a href="index.html">Home</a> <span>/</span>
    <a href="#">Shop</a> <span>/</span>
    <span>${product.title}</span>
  `;

  document.getElementById("pdDescription").innerHTML =
    product.description || "<p>No description found.</p>";

  // =========================
  // Gallery
  // =========================
  const mainImg = document.getElementById("pdMainImg");
  const thumbs = document.getElementById("pdThumbs");

  mainImg.src = product.images?.[0] || "";
  thumbs.innerHTML = "";

  (product.images || []).forEach((src, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pd_thumb" + (i === 0 ? " active" : "");
    btn.innerHTML = `<img src="${src}" alt="thumb">`;

    btn.addEventListener("click", () => {
      mainImg.src = src;
      setActive(btn, ".pd_thumb", "active");
    });

    thumbs.appendChild(btn);
  });

  // =========================
  // Colors
  // =========================
  const colorsWrap = document.getElementById("pdColors");
  colorsWrap.innerHTML = "";
  let selectedColor = product.colorOptions?.[0] || null;

  (product.colorOptions || []).forEach((c, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pd_color" + (idx === 0 ? " active" : "");
    b.style.setProperty("--c", c);
    b.title = c;

    b.addEventListener("click", () => {
      selectedColor = c;
      setActive(b, ".pd_color", "active");
    });

    colorsWrap.appendChild(b);
  });

  // =========================
  // Weights
  // =========================
  const weightsWrap = document.getElementById("pdWeights");
  weightsWrap.innerHTML = "";
  let selectedWeight = product.defaultWeight || product.weights?.[0] || null;

  (product.weights || []).forEach((w) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pd_weight" + (w === selectedWeight ? " active" : "");
    b.textContent = w;

    b.addEventListener("click", () => {
      selectedWeight = w;
      setActive(b, ".pd_weight", "active");
    });

    weightsWrap.appendChild(b);
  });

  // =========================
  // Quantity
  // =========================
  const qtyInput = document.getElementById("qtyInput");
  const qtyMinus = document.getElementById("qtyMinus");
  const qtyPlus = document.getElementById("qtyPlus");

  function getQty() {
    let v = parseInt(qtyInput.value || "1", 10);
    if (isNaN(v) || v < 1) v = 1;
    if (product.stock && v > product.stock) v = product.stock;
    qtyInput.value = v;
    return v;
  }

  qtyMinus.addEventListener("click", () => {
    qtyInput.value = Math.max(1, getQty() - 1);
  });

  qtyPlus.addEventListener("click", () => {
    qtyInput.value = getQty() + 1;
    getQty();
  });

  qtyInput.addEventListener("input", getQty);
  getQty();

  // =========================
  // ADD TO CART
  // =========================
  const addBtn = document.getElementById("pdAddToCart");
  const buyBtn = document.getElementById("pdBuyNow");

  addBtn.addEventListener("click", function (e) {
    e.preventDefault();

    if (product.stock <= 0) return alert("Out of stock!");

    if (!window.AromeCart || !window.AromeCart.getCart) {
      alert("Cart system not loaded! script.js আগে load করো.");
      return;
    }

    const qty = getQty();
    const cart = window.AromeCart.getCart();

    const variant = `${selectedColor || "Default"} / ${selectedWeight || ""}`.trim();

    const found = cart.find(i =>
      String(i.id) === String(product.id) &&
      String(i.variant || "") === String(variant)
    );

    if (found) found.qty = (Number(found.qty) || 0) + qty;
    else {
      cart.push({
        id: String(product.id),
        title: product.title,
        price: Number(product.price),
        img: product.images?.[0] || "",
        variant: variant,
        qty: qty
      });
    }

    window.AromeCart.setCart(cart);

    // ✅ IMPORTANT: use renderMini (and render alias also works)
    window.AromeCart.renderMini?.();
    window.AromeCart.openCart?.();
  });

  // =========================
  // BUY NOW
  // =========================
  buyBtn.addEventListener("click", function (e) {
    e.preventDefault();
    addBtn.click();
    setTimeout(() => {
      window.location.href = "checkout.html";
    }, 80);
  });
});