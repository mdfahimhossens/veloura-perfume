/* =========================================================
  AROME THEME - script.js (FULL FINAL VERSION - SINGLE CART SYSTEM)
  - Navbar hover (desktop) + submenu (mobile click)
  - Countdown timer
  - Cart sidebar (add/qty/remove/render) - SINGLE SOURCE
  - Shopping-cart.html page render
  - Auth: signup + login (localStorage)
  - Account page UI + address save + logout
  - Auth guards: account.html + checkout.html protect
  - Checkout summary + totals + place order (localStorage)
  - Wishlist (localStorage) + Navbar count + sync
========================================================= */

(function () {
  "use strict";

  // =========================
  // Helpers
  // =========================
  const money = (n) => `$${Number(n || 0).toFixed(2)}`;
  const clean = (s) => (s || "").trim();
  const normalizeEmail = (s) => clean(s).toLowerCase();
  const emailValid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  // =========================
  // Storage keys (✅ SINGLE SOURCE)
  // =========================
  const CART_KEY  = "arome_cart_v1";
  const USERS_KEY = "arome_users_v1";
  const AUTH_KEY  = "arome_auth_v1";
  const ADDR_KEY  = "arome_addr_v1";
  const ORDER_KEY = "arome_orders_v1";
  const WISHLIST_KEY = "arome_wishlist_v1";

  const getJSON = (key, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return (v ?? fallback);
    } catch {
      return fallback;
    }
  };
  const setJSON = (key, val) => localStorage.setItem(key, JSON.stringify(val));

  // =========================
  // Auth helpers
  // =========================
  const getAuth = () => getJSON(AUTH_KEY, null);
  const isLoggedIn = () => {
    const a = getAuth();
    return !!(a && a.isLoggedIn && a.email);
  };

  // =========================
  // ✅ Single cart helpers
  // =========================
  const getCart = () => getJSON(CART_KEY, []);
  const setCart = (cart) => setJSON(CART_KEY, cart);

  const calcCart = (cart) => {
    const qtyTotal = cart.reduce((a, i) => a + (Number(i.qty) || 0), 0);
    const subtotal = cart.reduce(
      (a, i) => a + ((Number(i.price) || 0) * (Number(i.qty) || 0)),
      0
    );
    return { qtyTotal, subtotal };
  };

  // =========================
  // ✅ Wishlist helpers
  // =========================
  const getWishlist = () => getJSON(WISHLIST_KEY, []);
  const setWishlist = (items) => setJSON(WISHLIST_KEY, items);

  const isInWishlist = (id) => getWishlist().some((x) => String(x.id) === String(id));

  const addToWishlist = (item) => {
    const items = getWishlist();
    if (!items.some((x) => String(x.id) === String(item.id))) {
      items.push(item);
      setWishlist(items);
    }
  };

  const removeFromWishlist = (id) => {
    const items = getWishlist().filter((x) => String(x.id) !== String(id));
    setWishlist(items);
  };

  const updateWishlistCount = () => {
    const el = document.getElementById("wishlistCount");
    if (!el) return;

    const count = getWishlist().length;
    el.textContent = count;
    el.style.display = count > 0 ? "inline-block" : "none";
  };

  const setHeartUI = (btnEl, active) => {
    if (!btnEl) return;
    const icon = btnEl.querySelector("i");
    if (!icon) return;

    icon.classList.toggle("far", !active);
    icon.classList.toggle("fas", active);

    btnEl.classList.toggle("is-fav", active);
    btnEl.setAttribute("aria-pressed", active ? "true" : "false");
    btnEl.setAttribute("role", "button");
  };

  const syncAllHearts = () => {
    document.querySelectorAll(".wishlistBtn").forEach((btn) => {
      const id = (btn.dataset.id || "").trim();
      if (!id) return;
      setHeartUI(btn, isInWishlist(id));
    });
    updateWishlistCount();
  };

  const emitWishlistChanged = () => window.dispatchEvent(new Event("wishlist:changed"));

  // expose (debug/use)
  window.AromeWishlist = {
    get: getWishlist,
    add: addToWishlist,
    remove: removeFromWishlist,
    count: () => getWishlist().length
  };

  // =========================
  // 1) Navbar hover/click
  // =========================
  (function navDropdown() {
    function isDesktop() {
      return window.matchMedia("(min-width: 992px)").matches;
    }

    document.querySelectorAll(".navbar .dropdown").forEach((dd) => {
      dd.addEventListener("mouseenter", () => {
        if (!isDesktop()) return;
        dd.classList.add("show");
        const menu = dd.querySelector(".dropdown-menu");
        if (menu) menu.classList.add("show");
      });

      dd.addEventListener("mouseleave", () => {
        if (!isDesktop()) return;
        dd.classList.remove("show");
        const menu = dd.querySelector(".dropdown-menu");
        if (menu) menu.classList.remove("show");
      });
    });

    // Submenu hover (desktop)
    document.querySelectorAll(".dropdown-submenu").forEach((sub) => {
      sub.addEventListener("mouseenter", () => {
        if (!isDesktop()) return;
        const menu = sub.querySelector(".dropdown-menu");
        if (menu) menu.style.display = "block";
      });

      sub.addEventListener("mouseleave", () => {
        if (!isDesktop()) return;
        const menu = sub.querySelector(".dropdown-menu");
        if (menu) menu.style.display = "none";
      });
    });

    // Submenu toggle on click (mobile)
    document.querySelectorAll(".dropdown-submenu > a").forEach((a) => {
      a.addEventListener("click", (e) => {
        if (isDesktop()) return;
        e.preventDefault();
        const menu = a.parentElement.querySelector(".dropdown-menu");
        if (!menu) return;
        menu.style.display = (menu.style.display === "block") ? "none" : "block";
      });
    });
  })();

  // =========================
  // 2) Countdown timer
  // =========================
  (function countdown() {
    const wrap = document.getElementById("dealCountdown");
    if (!wrap) return;

    // Month index: 0=Jan ... 2=March
    const targetDate = new Date(2026, 2, 28, 23, 59, 59);

    const elDays  = document.getElementById("cdDays");
    const elHours = document.getElementById("cdHours");
    const elMins  = document.getElementById("cdMins");
    const elSecs  = document.getElementById("cdSecs");
    if (!elDays || !elHours || !elMins || !elSecs) return;

    const pad = (n) => String(n).padStart(2, "0");

    function tick() {
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) {
        elDays.textContent = "00";
        elHours.textContent = "00";
        elMins.textContent = "00";
        elSecs.textContent = "00";
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days  = Math.floor(totalSeconds / (3600 * 24));
      const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
      const mins  = Math.floor((totalSeconds % 3600) / 60);
      const secs  = totalSeconds % 60;

      elDays.textContent  = pad(days);
      elHours.textContent = pad(hours);
      elMins.textContent  = pad(mins);
      elSecs.textContent  = pad(secs);
    }

    tick();
    setInterval(tick, 1000);
  })();

  // =========================
  // 3) Cart Sidebar (Drawer)
  // =========================
  (function cartDrawer() {
    const overlay  = document.getElementById("cartOverlay");
    const sidebar  = document.getElementById("cartSidebar");
    const openBtn  = document.getElementById("openCart");
    const closeBtn = document.getElementById("closeCart");

    const miniItemsEl    = document.getElementById("miniCartItems");
    const miniSubtotalEl = document.getElementById("miniCartSubtotal");
    const cartCountEl    = document.getElementById("cartCount");

    const openCart = () => {
      if (!overlay || !sidebar) return;
      overlay.classList.add("active");
      sidebar.classList.add("active");
      sidebar.setAttribute("aria-hidden", "false");
      document.body.classList.add("cart-open");
      document.body.style.overflow = "hidden";
    };

    const closeCart = () => {
      if (!overlay || !sidebar) return;
      overlay.classList.remove("active");
      sidebar.classList.remove("active");
      sidebar.setAttribute("aria-hidden", "true");
      document.body.classList.remove("cart-open");
      document.body.style.overflow = "";
    };

    const renderMini = () => {
      const cart = getCart();
      const { qtyTotal, subtotal } = calcCart(cart);

      if (cartCountEl) cartCountEl.textContent = qtyTotal;
      if (miniSubtotalEl) miniSubtotalEl.textContent = money(subtotal);

      if (!miniItemsEl) return;

      if (!cart.length) {
        miniItemsEl.innerHTML = `
          <div class="cartEmpty">
            <div class="emptyIcon">📦</div>
            <h5>Your cart is empty</h5>
            <a href="index.html">Continue shopping</a>
          </div>
        `;
        return;
      }

      miniItemsEl.innerHTML = cart.map(item => `
        <div class="cartItem" data-id="${item.id}" data-variant="${item.variant || ""}">
          <div class="cartItemImg">
            <img src="${item.img || ""}" alt="">
          </div>
          <div class="cartItemInfo">
            <h6>${item.title || "Product"}</h6>
            <small style="color:#777;">${item.variant || ""}</small>

            <div class="cartItemMeta">
              <div class="qty">
                <button class="qtyMinus" type="button">-</button>
                <input type="text" value="${item.qty}" readonly>
                <button class="qtyPlus" type="button">+</button>
              </div>

              <div style="display:flex; align-items:center; gap:10px;">
                <span class="cartItemPrice">${money((Number(item.price) || 0) * (Number(item.qty) || 0))}</span>
                <button class="removeItem" type="button" title="Remove">✕</button>
              </div>
            </div>
          </div>
        </div>
      `).join("");
    };

    // global cart API
    window.AromeCart = {
      key: CART_KEY,
      getCart,
      setCart,
      openCart,
      closeCart,
      renderMini
    };

    if (overlay && sidebar) {
      openBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        renderMini();
        openCart();
      });

      closeBtn?.addEventListener("click", closeCart);
      overlay?.addEventListener("click", closeCart);

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeCart();
      });
    }

    // initial badge render
    renderMini();
  })();

  // =========================
  // 3.1) Global click handler
  // - Add to cart buttons: .addToCartBtn
  // - Qty/remove inside drawer: .cartItem
  // - Wishlist buttons: .wishlistBtn
  // =========================
  document.addEventListener("click", function (e) {

    // ---- Wishlist toggle (single place) ----
    const wbtn = e.target.closest(".wishlistBtn");
    if (wbtn) {
      e.preventDefault();

      const id = (wbtn.dataset.id || "").trim();
      if (!id) return;

      if (isInWishlist(id)) {
        removeFromWishlist(id);
        setHeartUI(wbtn, false);
      } else {
        addToWishlist({
          id,
          title: wbtn.dataset.title || "",
          price: Number(wbtn.dataset.price || 0),
          img: wbtn.dataset.img || ""
        });
        setHeartUI(wbtn, true);
      }

      updateWishlistCount();
      emitWishlistChanged();
      return;
    }

    // ---- Add to cart ----
    const addBtn = e.target.closest(".addToCartBtn");
    if (addBtn) {
      e.preventDefault();

      const id = String(addBtn.dataset.id || "");
      const title = addBtn.dataset.title || "";
      const price = Number(addBtn.dataset.price || 0);
      const img = addBtn.dataset.img || "";
      const variant = addBtn.dataset.variant || "";

      if (!id || !title) return;

      const cart = getCart();
      const found = cart.find(i => String(i.id) === id && String(i.variant || "") === String(variant || ""));
      if (found) found.qty = (Number(found.qty) || 0) + 1;
      else cart.push({ id, title, price, img, variant, qty: 1 });

      setCart(cart);
      window.AromeCart?.renderMini?.();
      window.AromeCart?.openCart?.();
      return;
    }

    // ---- Drawer qty/remove ----
    const itemEl = e.target.closest(".cartItem");
    if (itemEl) {
      const id = String(itemEl.dataset.id || "");
      const variant = String(itemEl.dataset.variant || "");

      let cart = getCart();
      const idx = cart.findIndex(i => String(i.id) === id && String(i.variant || "") === variant);
      if (idx === -1) return;

      if (e.target.closest(".qtyPlus")) {
        cart[idx].qty = (Number(cart[idx].qty) || 0) + 1;
        setCart(cart);
        window.AromeCart?.renderMini?.();
        return;
      }

      if (e.target.closest(".qtyMinus")) {
        cart[idx].qty = (Number(cart[idx].qty) || 0) - 1;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
        setCart(cart);
        window.AromeCart?.renderMini?.();
        return;
      }

      if (e.target.closest(".removeItem")) {
        cart.splice(idx, 1);
        setCart(cart);
        window.AromeCart?.renderMini?.();
        return;
      }
    }
  });

  // =========================
  // 3.2) shopping-cart.html page render
  // =========================
  (function shoppingCartPage() {
    const pageItemsEl = document.getElementById("cartItems");
    const pageSubtotalEl = document.getElementById("cartSubtotal");
    if (!pageItemsEl || !pageSubtotalEl) return;

    const renderPage = () => {
      const cart = getCart();
      const { subtotal } = calcCart(cart);

      if (!cart.length) {
        pageItemsEl.innerHTML = `
          <div class="py-5 text-center">
            <h4 class="mb-2">Your cart is empty</h4>
            <p class="text-muted mb-4">Add some products to see them here.</p>
            <a class="btn btn-dark px-4" href="index.html">Continue shopping</a>
          </div>
        `;
        pageSubtotalEl.textContent = `$0.00 USD`;
        return;
      }

      pageItemsEl.innerHTML = cart.map(item => {
        const total = (Number(item.price) || 0) * (Number(item.qty) || 0);

        return `
          <div class="cart-row" data-id="${item.id}" data-variant="${item.variant || ""}">
            <div class="col-product">
              <div class="cart-prod">
                <div class="cart-thumb">
                  <img src="${item.img || ""}" alt="">
                </div>
                <div class="cart-prod-info">
                  <p class="m-0 cart-prod-type">Perfume</p>
                  <h6 class="m-0 cart-prod-title">${item.title || "Product"}</h6>
                  <p class="m-0 cart-prod-meta">${item.variant || ""}</p>
                </div>
              </div>
            </div>

            <div class="col-qty">
              <div class="qty-box">
                <button type="button" class="qty-btn qtyMinus">−</button>
                <span class="qty-val">${item.qty}</span>
                <button type="button" class="qty-btn qtyPlus">+</button>
              </div>
              <button class="remove-btn removeItem" type="button" title="Remove">
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>

            <div class="col-total">
              <strong>${money(total)}</strong>
            </div>
          </div>
        `;
      }).join("");

      pageSubtotalEl.textContent = `${money(subtotal)} USD`;
    };

    document.addEventListener("click", (e) => {
      const row = e.target.closest(".cart-row");
      if (!row) return;

      const id = String(row.dataset.id || "");
      const variant = String(row.dataset.variant || "");

      let cart = getCart();
      const idx = cart.findIndex(i => String(i.id) === id && String(i.variant || "") === variant);
      if (idx === -1) return;

      if (e.target.closest(".qtyPlus")) {
        cart[idx].qty = (Number(cart[idx].qty) || 0) + 1;
        setCart(cart);
        renderPage();
        window.AromeCart?.renderMini?.();
        return;
      }

      if (e.target.closest(".qtyMinus")) {
        cart[idx].qty = (Number(cart[idx].qty) || 0) - 1;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
        setCart(cart);
        renderPage();
        window.AromeCart?.renderMini?.();
        return;
      }

      if (e.target.closest(".removeItem")) {
        cart.splice(idx, 1);
        setCart(cart);
        renderPage();
        window.AromeCart?.renderMini?.();
        return;
      }
    });

    renderPage();
  })();

  // =========================
  // 4) Signup form
  // =========================
  (function signupAuth() {
    const form = document.getElementById("signupForm");
    if (!form) return;

    const firstName = document.getElementById("firstName");
    const lastName  = document.getElementById("lastName");
    const email     = document.getElementById("email");
    const password  = document.getElementById("password");

    const errFirst  = document.getElementById("errFirst");
    const errLast   = document.getElementById("errLast");
    const errEmail  = document.getElementById("errEmail");
    const errPass   = document.getElementById("errPass");
    const errGlobal = document.getElementById("errGlobal");
    const okGlobal  = document.getElementById("okGlobal");

    const clearMsgs = () => {
      [errFirst, errLast, errEmail, errPass, errGlobal].forEach(el => el && (el.textContent = ""));
      if (okGlobal) okGlobal.textContent = "";
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearMsgs();

      const fn = clean(firstName?.value);
      const ln = clean(lastName?.value);
      const em = normalizeEmail(email?.value);
      const pw = (password?.value || "");

      let hasErr = false;

      if (!fn) { if (errFirst) errFirst.textContent = "First name is required"; hasErr = true; }
      if (!ln) { if (errLast) errLast.textContent = "Last name is required"; hasErr = true; }

      if (!em) { if (errEmail) errEmail.textContent = "Email is required"; hasErr = true; }
      else if (!emailValid(em)) { if (errEmail) errEmail.textContent = "Please enter a valid email"; hasErr = true; }

      if (!pw) { if (errPass) errPass.textContent = "Password is required"; hasErr = true; }
      else if (pw.length < 6) { if (errPass) errPass.textContent = "Password must be at least 6 characters"; hasErr = true; }

      if (hasErr) return;

      const users = getJSON(USERS_KEY, []);
      const exists = users.some(u => (u.email || "").toLowerCase() === em);

      if (exists) {
        if (errGlobal) errGlobal.textContent = "This email is already registered. Please login.";
        return;
      }

      const user = {
        id: "u_" + Date.now(),
        firstName: fn,
        lastName: ln,
        name: `${fn} ${ln}`.trim(),
        email: em,
        password: pw,
        country: "Bangladesh",
        createdAt: new Date().toISOString()
      };

      users.push(user);
      setJSON(USERS_KEY, users);

      setJSON(AUTH_KEY, {
        isLoggedIn: true,
        userId: user.id,
        name: user.name,
        email: user.email,
        country: user.country
      });

      if (okGlobal) okGlobal.textContent = "Account created successfully! Redirecting...";

      setTimeout(() => {
        const next = sessionStorage.getItem("arome_redirect_after_login") || "account.html";
        sessionStorage.removeItem("arome_redirect_after_login");
        window.location.href = next;
      }, 700);
    });
  })();

  // =========================
  // 5) Login form
  // =========================
  (function loginAuth() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    const emailEl = document.getElementById("loginEmail");
    const passEl  = document.getElementById("loginPassword");

    const errEmail  = document.getElementById("errLoginEmail");
    const errPass   = document.getElementById("errLoginPass");
    const errGlobal = document.getElementById("errLoginGlobal");
    const okGlobal  = document.getElementById("okLoginGlobal");

    const clearMsgs = () => {
      [errEmail, errPass, errGlobal].forEach(el => el && (el.textContent = ""));
      if (okGlobal) okGlobal.textContent = "";
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearMsgs();

      const em = normalizeEmail(emailEl?.value);
      const pw = passEl?.value || "";

      let hasErr = false;

      if (!em) { if (errEmail) errEmail.textContent = "Email is required"; hasErr = true; }
      else if (!emailValid(em)) { if (errEmail) errEmail.textContent = "Please enter a valid email"; hasErr = true; }

      if (!pw) { if (errPass) errPass.textContent = "Password is required"; hasErr = true; }

      if (hasErr) return;

      const users = getJSON(USERS_KEY, []);
      const user = users.find(u => (u.email || "").toLowerCase() === em);

      if (!user) {
        if (errGlobal) errGlobal.textContent = "No account found with this email. Please sign up first.";
        return;
      }

      if ((user.password || "") !== pw) {
        if (errGlobal) errGlobal.textContent = "Incorrect password. Please try again.";
        return;
      }

      setJSON(AUTH_KEY, {
        isLoggedIn: true,
        userId: user.id,
        name: user.name || `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        email: user.email,
        country: user.country || "Bangladesh"
      });

      if (okGlobal) okGlobal.textContent = "Login successful! Redirecting...";

      setTimeout(() => {
        const next = sessionStorage.getItem("arome_redirect_after_login") || "account.html";
        sessionStorage.removeItem("arome_redirect_after_login");
        window.location.href = next;
      }, 600);
    });

    document.getElementById("forgotPass")?.addEventListener("click", () => {
      clearMsgs();
      if (errGlobal) errGlobal.textContent = "Demo theme: password reset is not connected.";
    });
  })();

  // =========================
  // 6) Auth Guards
  // =========================
  (function guards() {
    const path = (location.pathname || "").toLowerCase();
    const onAccount  = path.endsWith("/account.html")  || path.endsWith("account.html");
    const onCheckout = path.endsWith("/checkout.html") || path.endsWith("checkout.html");

    if (onAccount && !isLoggedIn()) {
      sessionStorage.setItem("arome_redirect_after_login", "account.html");
      location.replace("login.html");
      return;
    }

    if (onCheckout && !isLoggedIn()) {
      sessionStorage.setItem("arome_redirect_after_login", "checkout.html");
      location.replace("login.html");
      return;
    }

    const accountLink = document.getElementById("accountLink");
    if (accountLink) {
      accountLink.addEventListener("click", (e) => {
        if (!isLoggedIn()) {
          e.preventDefault();
          sessionStorage.setItem("arome_redirect_after_login", "account.html");
          location.href = "login.html";
        }
      });
    }

    const checkoutBtn = document.getElementById("checkoutBtn");
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", (e) => {
        if (!isLoggedIn()) {
          e.preventDefault();
          sessionStorage.setItem("arome_redirect_after_login", "checkout.html");
          location.href = "login.html";
        }
      });
    }
  })();

  // =========================
  // 7) Account page UI + address + logout
  // =========================
  (function accountPage() {
    const nameEl = document.getElementById("accName");
    if (!nameEl) return;

    const emailEl = document.getElementById("accEmail");
    const countryEl = document.getElementById("accCountry");

    const a = getAuth();
    nameEl.textContent = a?.name || "User";
    if (emailEl) emailEl.textContent = a?.email || "";
    if (countryEl) countryEl.textContent = a?.country || "Bangladesh";

    const $$ = (sel) => document.querySelectorAll(sel);
    const $ = (sel) => document.querySelector(sel);

    const showTab = (tab) => {
      $$(".acc_nav_btn").forEach(btn => btn.classList.toggle("is-active", btn.dataset.tab === tab));
      $$(".acc_tab").forEach(t => t.classList.remove("is-active"));
      const active = $("#tab-" + tab);
      if (active) active.classList.add("is-active");
    };

    $$(".acc_nav_btn").forEach(btn => {
      const tab = btn.dataset.tab;
      if (!tab) return;
      btn.addEventListener("click", () => showTab(tab));
    });

    const addrView1 = $("#addrLine1");
    const addrView2 = $("#addrLine2");
    const addrInput1 = $("#addrInput1");
    const addrInput2 = $("#addrInput2");
    const addrForm = $("#addressForm");
    const addressView = $("#addressView");
    const editBtn = $("#editAddrBtn");
    const cancelBtn = $("#cancelAddrBtn");

    const renderAddr = () => {
      const d = getJSON(ADDR_KEY, null) || {
        line1: "Dhaka, Bangladesh",
        line2: `Email: ${a?.email || ""}`
      };
      if (addrView1) addrView1.textContent = d.line1 || "";
      if (addrView2) addrView2.textContent = d.line2 || "";
    };

    const openAddrEdit = () => {
      const d = getJSON(ADDR_KEY, { line1: "", line2: "" });
      if (addrInput1) addrInput1.value = d.line1 || "";
      if (addrInput2) addrInput2.value = d.line2 || "";
      addrForm?.classList.remove("d-none");
      addressView?.classList.add("d-none");
    };

    const closeAddrEdit = () => {
      addrForm?.classList.add("d-none");
      addressView?.classList.remove("d-none");
    };

    renderAddr();

    editBtn?.addEventListener("click", openAddrEdit);
    cancelBtn?.addEventListener("click", closeAddrEdit);

    addrForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const line1 = clean(addrInput1?.value) || "Dhaka, Bangladesh";
      const line2 = clean(addrInput2?.value) || `Email: ${a?.email || ""}`;
      setJSON(ADDR_KEY, { line1, line2 });
      renderAddr();
      closeAddrEdit();
    });

    document.getElementById("accLogout")?.addEventListener("click", () => {
      localStorage.removeItem(AUTH_KEY);
      location.href = "index.html";
    });

    showTab("dashboard");
  })();

  // =========================
  // 8) Checkout page summary + totals + place order
  // =========================
  (function checkoutPage() {
    const summaryItems = document.getElementById("summaryItems");
    if (!summaryItems) return;

    const sumSubtotal = document.getElementById("sumSubtotal");
    const sumShipping = document.getElementById("sumShipping");
    const sumTax      = document.getElementById("sumTax");
    const sumTotal    = document.getElementById("sumTotal");
    const miniCount   = document.getElementById("miniCartCount");
    const emptyNote   = document.getElementById("emptyNote");
    const custEmail   = document.getElementById("custEmail");
    const custAvatar  = document.getElementById("custAvatar");

    const checkoutForm = document.getElementById("checkoutForm");
    const errCheckout  = document.getElementById("errCheckout");
    const payBtn       = document.getElementById("payNowBtn");

    const a = getAuth();
    if (custEmail && a?.email) custEmail.textContent = a.email;
    if (custAvatar && a?.name) custAvatar.textContent = (a.name.trim()[0] || "U").toUpperCase();

    const getShipping = () => {
      const el = document.querySelector("input[name='shipping']:checked");
      return el ? Number(el.value || 0) : 0;
    };

    const TAX_RATE = 0.15;

    const renderSummary = () => {
      const cart = getCart();

      if (!cart.length) {
        summaryItems.innerHTML = "";
        sumSubtotal.textContent = money(0);
        sumShipping.textContent = money(0);
        sumTax.textContent = money(0);
        sumTotal.textContent = money(0);
        if (miniCount) miniCount.textContent = "0";
        emptyNote?.classList.remove("d-none");
        if (payBtn) payBtn.disabled = true;
        return;
      }

      emptyNote?.classList.add("d-none");
      if (payBtn) payBtn.disabled = false;

      const qtyTotal = cart.reduce((x, i) => x + (Number(i.qty) || 0), 0);
      if (miniCount) miniCount.textContent = qtyTotal;

      summaryItems.innerHTML = cart.map(item => `
        <div class="summary_item">
          <div class="sum_img">
            <img src="${item.img || ""}" alt="">
            <span class="sum_qty">${item.qty}</span>
          </div>
          <div class="sum_info">
            <p class="sum_title">${item.title || "Product"}</p>
            <p class="sum_variant">${item.variant || ""}</p>
          </div>
          <div class="sum_price">${money((Number(item.price)||0) * (Number(item.qty)||0))}</div>
        </div>
      `).join("");

      const subtotal = cart.reduce((x, i) => x + ((Number(i.price) || 0) * (Number(i.qty) || 0)), 0);
      const shipping = getShipping();
      const tax = subtotal * TAX_RATE;
      const total = subtotal + shipping + tax;

      sumSubtotal.textContent = money(subtotal);
      sumShipping.textContent = money(shipping);
      sumTax.textContent = money(tax);
      sumTotal.textContent = money(total);
    };

    document.querySelectorAll("input[name='shipping']").forEach(r => {
      r.addEventListener("change", renderSummary);
    });

    checkoutForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (errCheckout) errCheckout.textContent = "";

      const cart = getCart();
      if (!cart.length) {
        if (errCheckout) errCheckout.textContent = "Your cart is empty.";
        return;
      }

      const last = clean(document.getElementById("lastName")?.value);
      const addr = clean(document.getElementById("address")?.value);
      const city = clean(document.getElementById("city")?.value);
      const ctry = clean(document.getElementById("shipCountry")?.value);

      let ok = true;
      const setErr = (id, msg) => {
        const el = document.getElementById(id);
        if (el) el.textContent = msg || "";
      };

      setErr("errLast", "");
      setErr("errAddress", "");
      setErr("errCity", "");
      setErr("errCountry", "");

      if (!ctry) { setErr("errCountry", "Country is required"); ok = false; }
      if (!last) { setErr("errLast", "Last name is required"); ok = false; }
      if (!addr) { setErr("errAddress", "Address is required"); ok = false; }
      if (!city) { setErr("errCity", "City is required"); ok = false; }

      if (!ok) {
        if (errCheckout) errCheckout.textContent = "Please fill the required fields.";
        return;
      }

      const subtotal = cart.reduce((x, i) => x + ((Number(i.price)||0) * (Number(i.qty)||0)), 0);
      const shipping = getShipping();
      const tax = subtotal * TAX_RATE;
      const total = subtotal + shipping + tax;

      const payment = document.querySelector("input[name='payment']:checked")?.value || "card";

      const orders = getJSON(ORDER_KEY, []);
      orders.unshift({
        id: "ord_" + Date.now(),
        createdAt: new Date().toISOString(),
        customerEmail: a?.email || "",
        items: cart,
        totals: { subtotal, shipping, tax, total },
        payment
      });
      setJSON(ORDER_KEY, orders);

      localStorage.removeItem(CART_KEY);
      window.location.href = "account.html";
    });

    renderSummary();
  })();

  // =========================
  // ✅ Wishlist init + sync
  // =========================
  document.addEventListener("DOMContentLoaded", syncAllHearts);
  window.addEventListener("wishlist:changed", syncAllHearts);
  window.addEventListener("storage", (e) => {
    if (e.key === WISHLIST_KEY) syncAllHearts();
  });

})(); // end IIFE