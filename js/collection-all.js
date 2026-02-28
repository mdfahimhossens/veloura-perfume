/* =========================================================
  COLLECTION + POPULAR SWIPER + SALE SWIPER (FINAL WORKING)
  Needs:
    - js/swiper-element-bundle.min.js (swiper web component)
    - js/products.js (window.PRODUCTS)
========================================================= */

(function () {
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const money = (n) => `$${Number(n || 0).toFixed(2)}`;

  // ---------- helpers ----------
  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function cap(s) {
    s = String(s || "");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
  }

  function uniq(arr) {
    return Array.from(new Set((arr || []).filter(Boolean)));
  }

  function renderStars(r) {
    const full = Math.round(Number(r || 0));
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += `<i class="fa-star ${i <= full ? "fa-solid" : "fa-regular"}"></i>`;
    }
    return html;
  }

  // ---------- normalize products ----------
  function normalize(p) {
    const price = Number(p.price || 0);
    const oldPrice = p.oldPrice == null ? null : Number(p.oldPrice);
    const rating = Number(p.rating || 0);
    const stock = Number(p.stock || 0);
    const inStock = stock > 0;

    return {
      id: p.id,
      sku: p.sku || "",
      title: p.title || "Untitled",
      rating: Math.max(0, Math.min(5, rating)),
      reviews: Number(p.reviews || 0),

      price,
      oldPrice,
      fromPrice: !!p.fromPrice,

      stock,
      inStock,

      badge: (p.badge || "none").toLowerCase(), // save | soldout | none
      badgeText: p.badgeText || "",

      colors: Array.isArray(p.colorOptions) ? p.colorOptions.map(x => String(x).toLowerCase()) : [],
      weights: Array.isArray(p.weights) ? p.weights.map(x => String(x)) : [],
      defaultWeight: p.defaultWeight || "",

      image: (p.images && p.images[0]) ? p.images[0] : "img/products/1.jpg",
    };
  }

  const RAW = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  const PRODUCTS = RAW.map(normalize);

  // ---------- DOM refs (collection page parts; optional) ----------
  const grid = $("#collectionGrid");
  const productCount = $("#productCount");
  const activeFiltersEl = $("#activeFilters");
  const sortBy = $("#sortBy");

  // ---------- State ----------
  const state = {
    view: "grid",
    sort: "featured",
    availability: new Set(), // in | out
    badge: new Set(),        // save | soldout | none
    colors: new Set(),
    weights: new Set(),
    priceMin: null,
    priceMax: null,
  };

  // ---------- Accordion ----------
  function bindAccordion() {
    $$(".filterTitle").forEach(btn => {
      btn.addEventListener("click", () => {
        btn.closest(".filterGroup")?.classList.toggle("open");
      });
    });
    $$(".filterGroup").slice(0, 2).forEach(g => g.classList.add("open"));
  }

  function badgeLabel(v) {
    if (v === "save") return "On Sale";
    if (v === "soldout") return "Sold out";
    return "Regular";
  }

  // ---------- Build dynamic filters ----------
  function buildDynamicFilters() {
    const colorWrap = document.querySelector(`[data-dynamic="color"]`);
    const weightWrap = document.querySelector(`[data-dynamic="weight"]`);
    const badgeWrap = document.querySelector(`[data-dynamic="badge"]`);

    const allColors = uniq(PRODUCTS.flatMap(p => p.colors)).sort((a, b) => a.localeCompare(b));
    const allWeights = uniq(PRODUCTS.flatMap(p => p.weights)).sort((a, b) => a.localeCompare(b));
    const badgeOptions = ["save", "soldout", "none"];

    if (colorWrap) {
      colorWrap.innerHTML = allColors.map(v => `
        <label class="checkRow">
          <input type="checkbox" data-filter="colors" value="${escapeHtml(v)}" />
          <span>${cap(v)}</span>
          <small data-count="colors:${escapeHtml(v)}">(0)</small>
        </label>
      `).join("");
    }

    if (weightWrap) {
      weightWrap.innerHTML = allWeights.map(v => `
        <label class="checkRow">
          <input type="checkbox" data-filter="weights" value="${escapeHtml(v)}" />
          <span>${escapeHtml(v)}</span>
          <small data-count="weights:${escapeHtml(v)}">(0)</small>
        </label>
      `).join("");
    }

    if (badgeWrap) {
      badgeWrap.innerHTML = badgeOptions.map(v => `
        <label class="checkRow">
          <input type="checkbox" data-filter="badge" value="${escapeHtml(v)}" />
          <span>${badgeLabel(v)}</span>
          <small data-count="badge:${escapeHtml(v)}">(0)</small>
        </label>
      `).join("");
    }
  }

  // ---------- Events ----------
  function bindEvents() {
    document.addEventListener("change", (e) => {
      const el = e.target;
      if (!(el instanceof HTMLInputElement)) return;

      const key = el.getAttribute("data-filter");
      if (!key) return;
      const val = el.value;

      if (key === "availability") el.checked ? state.availability.add(val) : state.availability.delete(val);
      if (key === "badge") el.checked ? state.badge.add(val) : state.badge.delete(val);
      if (key === "colors") el.checked ? state.colors.add(val) : state.colors.delete(val);
      if (key === "weights") el.checked ? state.weights.add(val) : state.weights.delete(val);

      render();
    });

    sortBy?.addEventListener("change", (e) => {
      state.sort = e.target.value;
      render();
    });

    $$(".viewBtn").forEach(b => {
      b.addEventListener("click", () => {
        $$(".viewBtn").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        state.view = b.dataset.view;

        if (grid) {
          if (state.view === "list") grid.classList.add("listView");
          else grid.classList.remove("listView");
        }
      });
    });

    $("#applyPrice")?.addEventListener("click", () => {
      const min = Number($("#minPrice")?.value || "");
      const max = Number($("#maxPrice")?.value || "");
      state.priceMin = Number.isFinite(min) ? min : null;
      state.priceMax = Number.isFinite(max) ? max : null;
      render();
    });

    $("#clearFilters")?.addEventListener("click", () => {
      state.availability.clear();
      state.badge.clear();
      state.colors.clear();
      state.weights.clear();
      state.priceMin = null;
      state.priceMax = null;

      $$(".filterBox input[type='checkbox']").forEach(i => i.checked = false);
      const minEl = $("#minPrice"); if (minEl) minEl.value = "";
      const maxEl = $("#maxPrice"); if (maxEl) maxEl.value = "";

      render();
    });
  }

  // ---------- filtering ----------
  function matchSet(valueArr, set) {
    if (set.size === 0) return true;
    return (valueArr || []).some(v => set.has(String(v)));
  }

  function filtered() {
    return PRODUCTS.filter(p => {
      if (state.availability.size) {
        const okIn = state.availability.has("in") && p.inStock;
        const okOut = state.availability.has("out") && !p.inStock;
        if (!(okIn || okOut)) return false;
      }

      if (state.priceMin !== null && p.price < state.priceMin) return false;
      if (state.priceMax !== null && p.price > state.priceMax) return false;

      if (state.badge.size) {
        const actualBadge = (!p.inStock) ? "soldout" : (p.badge || "none");
        if (!state.badge.has(actualBadge)) return false;
      }

      if (!matchSet(p.colors, state.colors)) return false;
      if (!matchSet(p.weights, state.weights)) return false;

      return true;
    });
  }

  function sorted(list) {
    const arr = [...list];
    switch (state.sort) {
      case "price_low": return arr.sort((a, b) => a.price - b.price);
      case "price_high": return arr.sort((a, b) => b.price - a.price);
      case "rating": return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      default: return arr;
    }
  }

  // ---------- chips ----------
  function renderChips() {
    if (!activeFiltersEl) return;

    const chips = [];

    if (state.priceMin !== null || state.priceMax !== null) {
      chips.push({ type: "price", label: `Price: ${state.priceMin ?? 0} - ${state.priceMax ?? "∞"}` });
    }

    if (state.availability.size) {
      const t = Array.from(state.availability).map(v => v === "in" ? "In stock" : "Out of stock").join(", ");
      chips.push({ type: "availability", label: t });
    }

    if (state.badge.size) {
      Array.from(state.badge).forEach(v => chips.push({ type: "badge", value: v, label: `Badge: ${badgeLabel(v)}` }));
    }

    if (state.colors.size) {
      Array.from(state.colors).forEach(v => chips.push({ type: "colors", value: v, label: `Color: ${cap(v)}` }));
    }

    if (state.weights.size) {
      Array.from(state.weights).forEach(v => chips.push({ type: "weights", value: v, label: `Weight: ${v}` }));
    }

    activeFiltersEl.innerHTML = chips.map((c, i) => `
      <span class="filterChip">
        ${escapeHtml(c.label)}
        <button type="button" data-chip="${i}" aria-label="Remove">×</button>
      </span>
    `).join("");

    $$("[data-chip]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.getAttribute("data-chip"));
        const chip = chips[i];
        if (!chip) return;

        if (chip.type === "price") {
          state.priceMin = null; state.priceMax = null;
          const minEl = $("#minPrice"); if (minEl) minEl.value = "";
          const maxEl = $("#maxPrice"); if (maxEl) maxEl.value = "";
        }

        if (chip.type === "availability") {
          state.availability.clear();
          $$("input[data-filter='availability']").forEach(x => x.checked = false);
        }

        if (chip.type === "badge") {
          state.badge.delete(chip.value);
          const cb = $(`input[data-filter="badge"][value="${chip.value}"]`);
          if (cb) cb.checked = false;
        }

        if (chip.type === "colors") {
          state.colors.delete(chip.value);
          const cb = $(`input[data-filter="colors"][value="${chip.value}"]`);
          if (cb) cb.checked = false;
        }

        if (chip.type === "weights") {
          state.weights.delete(chip.value);
          const cb = $(`input[data-filter="weights"][value="${chip.value}"]`);
          if (cb) cb.checked = false;
        }

        render();
      });
    });
  }

  // ---------- products render ----------
  function renderProducts(list) {
    if (!grid) return;

    grid.innerHTML = list.map(p => {
      const isSold = !p.inStock;

      const badgeHtml = isSold
        ? `<span class="pBadge sold">Sold out</span>`
        : (p.badge === "save" ? `<span class="pBadge">${escapeHtml(p.badgeText || "Save")}</span>` : "");

      const priceHtml = p.fromPrice ? `From ${money(p.price)}` : money(p.price);
      const oldHtml = (p.oldPrice && p.oldPrice > p.price) ? `<del>${money(p.oldPrice)}</del>` : "";

      return `
        <article class="pCard">
          <div class="pImg">
            <div class="pBadges">${badgeHtml}</div>

            <div class="pActions">
              <button class="pActBtn" type="button" title="Wishlist"><i class="fa-regular fa-heart"></i></button>
              <a class="pActBtn" href="product.html?id=${encodeURIComponent(p.id)}" title="View">
                <i class="fa-regular fa-eye"></i>
              </a>
            </div>

            <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;width:100%;text-align:center">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />
            </a>
          </div>

          <div class="pInfo">
            <div class="pStars">${renderStars(p.rating)}</div>
            <h3 class="pTitle">${escapeHtml(p.title)}</h3>
            <div class="pPrice">${priceHtml} ${oldHtml}</div>
          </div>
        </article>
      `;
    }).join("");
  }

  function updateCounts(visibleList) {
    if (productCount) productCount.textContent = String(visibleList.length);

    const inCount = PRODUCTS.filter(p => p.inStock).length;
    const outCount = PRODUCTS.filter(p => !p.inStock).length;

    const inEl = $("#countIn"); if (inEl) inEl.textContent = `(${inCount})`;
    const outEl = $("#countOut"); if (outEl) outEl.textContent = `(${outCount})`;

    const badgeCount = {
      save: PRODUCTS.filter(p => p.inStock && p.badge === "save").length,
      soldout: PRODUCTS.filter(p => !p.inStock).length,
      none: PRODUCTS.filter(p => p.inStock && (p.badge === "none" || !p.badge)).length,
    };

    ["save", "soldout", "none"].forEach(b => {
      const el = document.querySelector(`[data-count="badge:${b}"]`);
      if (el) el.textContent = `(${badgeCount[b] || 0})`;
    });

    const allColors = uniq(PRODUCTS.flatMap(p => p.colors));
    allColors.forEach(c => {
      const el = document.querySelector(`[data-count="colors:${c}"]`);
      if (el) el.textContent = `(${PRODUCTS.filter(p => p.colors.includes(c)).length})`;
    });

    const allWeights = uniq(PRODUCTS.flatMap(p => p.weights));
    allWeights.forEach(w => {
      const el = document.querySelector(`[data-count="weights:${w}"]`);
      if (el) el.textContent = `(${PRODUCTS.filter(p => p.weights.includes(w)).length})`;
    });
  }

  // ---------- SWIPER helper (inject + init + loop warning fix) ----------
  function initInjectedSwiper(swiperEl, slidesHtml, itemsLen) {
    if (!swiperEl) return;

    swiperEl.innerHTML = slidesHtml;

    const perView =
      window.matchMedia("(min-width:1200px)").matches ? 4 :
      window.matchMedia("(min-width:992px)").matches  ? 3 :
      window.matchMedia("(min-width:576px)").matches  ? 2 : 1;

    // loop only when enough slides
    const shouldLoop = itemsLen > perView;
    swiperEl.setAttribute("loop", shouldLoop ? "true" : "false");

    setTimeout(() => {
      try {
        if (swiperEl.getAttribute("init") === "false") {
          swiperEl.initialize();
        } else if (swiperEl.swiper) {
          swiperEl.swiper.update();
        }
      } catch (e) {
        console.error("Swiper init failed:", e);
      }
    }, 0);
  }

  // ---------- POPULAR SWIPER ----------
  function renderPopularSlider() {
    const popWrap = $("#popularSwiper");
    if (!popWrap) return;

    let items = PRODUCTS.slice(0, 12);

    // duplicate if too few
    if (items.length && items.length < 6) {
      const copy = [...items];
      while (items.length < 6) items = items.concat(copy);
      items = items.slice(0, 12);
    }

    const slidesHtml = items.map(p => {
      const isSold = !p.inStock;

      const badgeHtml = isSold
        ? `<span class="pBadge sold">Sold out</span>`
        : (p.badge === "save" ? `<span class="pBadge">${escapeHtml(p.badgeText || "Save")}</span>` : "");

      const priceHtml = p.fromPrice ? `From ${money(p.price)}` : money(p.price);
      const oldHtml = (p.oldPrice && p.oldPrice > p.price) ? `<del>${money(p.oldPrice)}</del>` : "";

      return `
        <swiper-slide>
          <article class="pCard">
            <div class="pImg">
              <div class="pBadges">${badgeHtml}</div>
              <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;width:100%;text-align:center">
                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />
              </a>
            </div>
            <div class="pInfo">
              <div class="pStars">${renderStars(p.rating)}</div>
              <h3 class="pTitle">${escapeHtml(p.title)}</h3>
              <div class="pPrice">${priceHtml} ${oldHtml}</div>
            </div>
          </article>
        </swiper-slide>
      `;
    }).join("");

    initInjectedSwiper(popWrap, slidesHtml, items.length);
  }

  // ---------- SALE SWIPER ----------
  function renderSaleSlider() {
    const saleWrap = document.querySelector("swiper-container.saleSwiper");
    if (!saleWrap) return;

    let items = PRODUCTS.filter(p => (p.oldPrice && p.oldPrice > p.price) || p.badge === "save");
    items = (items.length ? items : PRODUCTS).slice(0, 12);

    if (items.length && items.length < 6) {
      const copy = [...items];
      while (items.length < 6) items = items.concat(copy);
      items = items.slice(0, 12);
    }

    const slidesHtml = items.map(p => {
      const isSold = !p.inStock;

      const badgeHtml = isSold
        ? `<span class="pBadge sold">Sold out</span>`
        : (p.badge === "save" ? `<span class="pBadge">${escapeHtml(p.badgeText || "Save")}</span>` : "");

      const priceHtml = p.fromPrice ? `From ${money(p.price)}` : money(p.price);
      const oldHtml = (p.oldPrice && p.oldPrice > p.price) ? `<del>${money(p.oldPrice)}</del>` : "";

      return `
        <swiper-slide>
          <article class="pCard">
            <div class="pImg">
              <div class="pBadges">${badgeHtml}</div>
              <a href="product.html?id=${encodeURIComponent(p.id)}" style="display:block;width:100%;text-align:center">
                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />
              </a>
            </div>
            <div class="pInfo">
              <div class="pStars">${renderStars(p.rating)}</div>
              <h3 class="pTitle">${escapeHtml(p.title)}</h3>
              <div class="pPrice">${priceHtml} ${oldHtml}</div>
            </div>
          </article>
        </swiper-slide>
      `;
    }).join("");

    initInjectedSwiper(saleWrap, slidesHtml, items.length);
  }

  // ---------- main render ----------
  function render() {
    const f = filtered();
    const s = sorted(f);

    renderChips();
    renderProducts(s);
    updateCounts(s);
  }

  // ---------- init ----------
  function init() {
    if (!PRODUCTS.length) {
      console.warn("window.PRODUCTS empty. Check script order: products.js must be before collection-all.js");
    }

    bindAccordion();
    buildDynamicFilters();
    bindEvents();

    // ✅ both swipers
    renderPopularSlider();
    renderSaleSlider();

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();