// js/products.js
window.PRODUCTS = [
  {
    id: "p1",
    sku: "P-3010",
    title: "Love Edition For Her",
    rating: 5,
    reviews: 2,
    price: 30.0,
    oldPrice: 60.0,
    fromPrice: false,
    stock: 8,
    badge: "save",           // save | soldout | none
    badgeText: "Save 50%",
    colorOptions: ["red", "white", "black"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "100ML",
    images: ["img/products/1.jpg"],
    description: `
      <p>Elegant and long-lasting fragrance crafted for her. Perfect for daily and special occasions.</p>
      <ul>
        <li>Premium quality perfume</li>
        <li>Long lasting scent</li>
        <li>Best for gifting</li>
      </ul>
    `
  },

  {
    id: "p2",
    sku: "P-3011",
    title: "Arome Le Parfum",
    rating: 5,
    reviews: 2,
    price: 79.0,             // From $79.00
    oldPrice: null,
    fromPrice: true,
    stock: 6,
    badge: "none",
    badgeText: "",
    colorOptions: ["orange", "white", "black"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "100ML",
    images: ["img/products/2.jpg"],
    description: `<p>Fresh & modern notes with a smooth finish.</p>`
  },

  {
    id: "p3",
    sku: "P-0101",
    title: "Aersace For Men",
    rating: 5,
    reviews: 5,
    price: 50.99,
    oldPrice: null,
    fromPrice: false,
    stock: 10,
    badge: "none",
    badgeText: "",
    colorOptions: ["red", "black"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "200ML",
    images: ["img/products/3.jpg"],
    description: `<p>Classic fragrance with premium projection and longevity.</p>`
  },

  {
    id: "p4",
    sku: "P-0102",
    title: "Million Gold for Her",
    rating: 5,
    reviews: 7,
    price: 50.0,
    oldPrice: null,
    fromPrice: false,
    stock: 4,
    badge: "none",
    badgeText: "",
    colorOptions: ["black", "white"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "100ML",
    images: ["img/products/4.jpg"],
    description: `<p>Premium blend with strong longevity.</p>`
  },

  {
    id: "p5",
    sku: "P-3014",
    title: "Arome Virtual Flower",
    rating: 5,
    reviews: 9,
    price: 200.0,            // From $200.00
    oldPrice: 300.0,
    fromPrice: true,
    stock: 12,
    badge: "save",
    badgeText: "Save 11%",
    colorOptions: ["pink", "white"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "100ML",
    images: ["img/products/5.jpg"],
    description: `<p>Soft floral notes with a romantic vibe.</p>`
  },

  {
    id: "p6",
    sku: "P-3015",
    title: "Black Wild Fragrance",
    rating: 4,
    reviews: 11,
    price: 30.0,
    oldPrice: 60.0,
    fromPrice: false,
    stock: 9,
    badge: "save",
    badgeText: "Save 50%",
    colorOptions: ["black", "gold"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "200ML",
    images: ["img/products/6.jpg"],
    description: `<p>Bold dark scent with a strong finish and great longevity.</p>`
  },

  {
    id: "p7",
    sku: "P-3016",
    title: "Brown Devotion Man",
    rating: 5,
    reviews: 14,
    price: 50.0,
    oldPrice: null,
    fromPrice: false,
    stock: 3,
    badge: "none",
    badgeText: "",
    colorOptions: ["brown", "black"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "100ML",
    images: ["img/products/7.jpg"],
    description: `<p>Warm masculine fragrance with smooth performance.</p>`
  },

  {
    id: "p8",
    sku: "P-3017",
    title: "Essence Pour Home",
    rating: 3,
    reviews: 3,
    price: 50.0,             // From $50.00
    oldPrice: 60.0,
    fromPrice: true,
    stock: 0,                // SOLD OUT
    badge: "soldout",
    badgeText: "Sold out",
    colorOptions: ["green", "amber"],
    weights: ["100ML", "200ML", "500ML"],
    defaultWeight: "500ML",
    images: ["img/products/8.jpg"],
    description: `<p>Elegant home essence with a clean, refreshing vibe.</p>`
  }
];

 (function () {
    // ✅ কোন কোন product popular হবে (স্ক্রিনশট অনুযায়ী p1-p6)
    const POPULAR_IDS = ["p1", "p2", "p3", "p4", "p5", "p6"];

    // ✅ Safe helper
    const money = (n) => `$${Number(n || 0).toFixed(2)}`;

    const getBadgeHtml = (p) => {
      // placeholder badge রাখতে চাইলে (hide করে রাখবে)
      if (!p.badge || p.badge === "none") {
        return `<span class="product_badge d-none">Save 50%</span>`;
      }
      if (p.badge === "soldout") {
        return `<span class="product_badge badge_soldout">${p.badgeText || "Sold out"}</span>`;
      }
      // save
      return `<span class="product_badge badge_save">${p.badgeText || "Save"}</span>`;
    };

    const getPriceHtml = (p) => {
      // From price
      if (p.fromPrice) {
        const left = `<li><div class="price_down_up"><p>From ${money(p.price)}</p></div></li>`;
        const right = p.oldPrice ? `<li><div class="price_regular"><p>${money(p.oldPrice)}</p></div></li>` : "";
        return `${left}${right}`;
      }

      // Normal price
      const left = `<li><div class="price_down_up"><p>${money(p.price)}</p></div></li>`;
      const right = p.oldPrice ? `<li><div class="price_regular"><p>${money(p.oldPrice)}</p></div></li>` : "";
      return `${left}${right}`;
    };

    const renderSlide = (p) => {
      const img = (p.images && p.images[0]) ? p.images[0] : "img/products/1.jpg";
      const href = `product.html?id=${encodeURIComponent(p.id)}`;
      const isSoldOut = Number(p.stock) <= 0 || p.badge === "soldout";

      // Sold out হলে cart button hide (তুমি চাইলে d-none সরিয়ে disable রাখতে পারো)
      const cartBtnClass = `addToCartBtn${isSoldOut ? " d-none disabled" : ""}`;

      return `
        <swiper-slide>
          <div class="swiper-slider">
            <div class="product_item">
              <div class="product_img">

                ${getBadgeHtml(p)}

                <a href="${href}">
                  <img src="${img}" alt="${p.title || ""}">
                </a>

                <div class="product_whislist">
                  <ul>
                    <li>
                      <div class="whislist">
                        <a href="#"><i class="far fa-heart"></i></a>
                      </div>
                    </li>

                    <li class="mt-2">
                      <div class="whislist">
                        <a href="${href}"><i class="fa fa-eye"></i></a>
                      </div>
                    </li>

                    <li class="mt-2">
                      <div class="whislist">
                        <a href="javascript:void(0)"
                           class="${cartBtnClass}"
                           data-id="${p.id}"
                           data-title="${(p.title || "").replace(/"/g, "&quot;")}"
                           data-price="${Number(p.price || 0).toFixed(2)}"
                           data-img="${img}">
                          <i class="fa fa-shopping-bag"></i>
                        </a>
                      </div>
                    </li>
                  </ul>
                </div>

              </div>

              <div class="product_title">
                <h5><a href="${href}">${p.title || ""}</a></h5>

                <div class="product_price">
                  <ul class="d-flex justify-content-center align-items-center gap-3">
                    ${getPriceHtml(p)}
                  </ul>
                </div>
              </div>

            </div>
          </div>
        </swiper-slide>
      `;
    };

    // ✅ main
    document.addEventListener("DOMContentLoaded", function () {
      const swiperEl = document.getElementById("popularSwiper");
      if (!swiperEl) return;

      const products = (window.PRODUCTS || [])
        .filter(p => POPULAR_IDS.includes(p.id));

      swiperEl.innerHTML = products.map(renderSlide).join("");

      // ✅ initialize swiper-container (because init="false")
      swiperEl.initialize();
    });
  })();