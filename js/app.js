(function () {
  const BASE_LANG = document.documentElement.lang === "ru" ? "ru" : "ua";
  const IS_SUBDIR = window.location.pathname.includes("/ru/");
  const PREFIX = IS_SUBDIR ? "../" : "";
  const PAGE_ID = document.body.dataset.page || "index";

  let currentLang = localStorage.getItem("soap_ui_lang") === "en" ? "en" : BASE_LANG;
  let products = [];
  let reviewsList = [];
  let customBlocks = {};
  let minOrderAmount = 300;
  let activeFilter = "all";
  let currentPage = 1;
  let cart = [];
  let db = null;
  let isSubmittingOrder = false;

  const FALLBACK_PRODUCTS = [
    {
      id: "lavanda-olive",
      slug: "lavandovoe-mylo",
      nameUA: "Лавандове мило на оливковій олії",
      nameRU: "Лавандовое мыло на оливковом масле",
      nameEN: "Lavender Olive Oil Soap",
      shortDescUA: "М'яке мило ручної роботи з оливковою олією, олією ши та ефірною олією лаванди.",
      shortDescRU: "Мягкое мыло ручной работы с оливковым маслом, маслом ши и эфирным маслом лаванды.",
      aromaUA: "Лаванда та трави",
      aromaRU: "Лаванда и травы",
      price: 110,
      weight: 100,
      inStock: true,
      purposes: ["body", "face", "hands"],
      images: []
    },
    {
      id: "coffee-scrub",
      slug: "kavovyy-skrab",
      nameUA: "Кавовий скраб-брусок для тіла",
      nameRU: "Кофейный скраб-брусок для тела",
      nameEN: "Coffee Scrub Soap Bar",
      shortDescUA: "Натуральне скраб-мило з меленою кавою та рослинними оліями для оновлення шкіри.",
      shortDescRU: "Натуральное скраб-мыло с молотым кофе и растительными маслами для обновления кожи.",
      aromaUA: "Свіжа кава",
      aromaRU: "Свежий кофе",
      price: 120,
      weight: 105,
      inStock: true,
      purposes: ["body", "hands"],
      images: []
    },
    {
      id: "white-clay",
      slug: "mylo-z-biloyu-hlynoyu",
      nameUA: "Мило з білою глиною та ромашкою",
      nameRU: "Мыло с белой глиной и ромашкой",
      nameEN: "White Clay & Chamomile Soap",
      shortDescUA: "Делікатне очищення для обличчя та чутливої шкіри без пересушування.",
      shortDescRU: "Деликатное очищение для лица и чувствительной кожи без пересушивания.",
      aromaUA: "Ромашка",
      aromaRU: "Ромашка",
      price: 115,
      weight: 100,
      inStock: true,
      purposes: ["face", "intimate", "kids"],
      images: []
    },
    {
      id: "hair-burdock",
      slug: "tverdyy-shampun-mylo",
      nameUA: "Твердий шампунь з реп'яховою олією",
      nameRU: "Твёрдый шампунь с репейным маслом",
      nameEN: "Burdock Oil Shampoo Bar",
      shortDescUA: "Натуральний шампуневий брусок для догляду за волоссям та зміцнення коренів.",
      shortDescRU: "Натуральный шампуневый брусок для ухода за волосами и укрепления корней.",
      aromaUA: "Трав'яний відвар",
      aromaRU: "Травяной отвар",
      price: 130,
      weight: 95,
      inStock: true,
      purposes: ["hair", "body"],
      images: []
    }
  ];

  const FALLBACK_REVIEWS = [
    {
      authorUA: "Олена К.",
      authorRU: "Елена К.",
      authorEN: "Olena K.",
      cityUA: "м. Одеса",
      cityRU: "г. Одесса",
      cityEN: "Odesa",
      rating: 5,
      textUA: "Дуже приємне мило, шкіра після нього м'яка і не суха. Замовлення прийшло швидко.",
      textRU: "Очень приятное мыло, кожа после него мягкая и не сухая. Заказ пришёл быстро.",
      textEN: "Very gentle soap, skin feels soft and not dry. Fast delivery."
    },
    {
      authorUA: "Андрій М.",
      authorRU: "Андрей М.",
      authorEN: "Andrii M.",
      cityUA: "м. Миколаїв",
      cityRU: "г. Николаев",
      cityEN: "Mykolaiv",
      rating: 5,
      textUA: "Беремо вже не вперше: кавовий скраб і лавандове мило подобаються найбільше.",
      textRU: "Берём уже не первый раз: кофейный скраб и лавандовое мыло нравятся больше всего.",
      textEN: "Ordering again: coffee scrub and lavender soap are our favorites."
    },
    {
      authorUA: "Ірина В.",
      authorRU: "Ирина В.",
      authorEN: "Iryna V.",
      cityUA: "м. Київ",
      cityRU: "г. Киев",
      cityEN: "Kyiv",
      rating: 5,
      textUA: "Акуратне пакування та натуральний склад, брала кілька брусків на подарунки.",
      textRU: "Аккуратная упаковка и натуральный состав, брала несколько брусков на подарки.",
      textEN: "Neat packaging and natural ingredients, ordered several bars as gifts."
    }
  ];

  try {
    cart = JSON.parse(localStorage.getItem("soap_cart") || "[]");
    if (!Array.isArray(cart)) cart = [];
  } catch (e) {
    cart = [];
  }

  function resolveAssetUrl(src, bustCache = false) {
    if (!src) return "";
    let resolved = src;
    if (!src.startsWith("http") && !src.startsWith("data:") && !src.startsWith("../")) {
      resolved = PREFIX + src;
    }
    if (bustCache && !resolved.startsWith("data:")) {
      const sep = resolved.includes("?") ? "&" : "?";
      resolved = `${resolved}${sep}cb=${Date.now()}`;
    }
    return resolved;
  }

  const I18N_MAP = {
    ua: {
      inStock: "В наявності",
      outStock: "Закінчилось",
      buy: "Купити",
      details: "Детальніше",
      weight: "Вага",
      gr: "г",
      currency: "грн",
      deliveryPrefix: "Доставка:",
      defaultCity: "Миколаїв",
      changeCity: "змінити місто",
      deliveryNP: "Новою Поштою з Миколаєва",
      emptyCart: "Кошик поки порожній. Оберіть натуральне мило з каталогу!",
      minOrderNotice: "Мінімальна сума замовлення: {min} грн. Додайте ще товарів на {diff} грн.",
      minOrderAlert: "Мінімальна сума замовлення становить {min} грн. Додайте ще товарів на {diff} грн.",
      sendingOrder: "Надсилаємо...",
      orderSent: "Дякуємо! Замовлення прийнято. Олег зв'яжеться з вами найближчим часом.",
      purposes: {
        all: "Всі сорти",
        body: "Для тіла",
        face: "Для обличчя",
        hands: "Для рук",
        hair: "Для волосся",
        intimate: "Інтимна гігієна",
        kids: "Дитяче",
        candles: "Свічки"
      },
      ui: {
        brandEyebrow: "Інтернет-магазин Миловарич",
        brandTitle: "Мило від Олега Карпова",
        brandSub: "Майстерня натурального мила",
        navCatalog: "Каталог мила",
        navGuide: "Підбір за типом",
        navProcess: "Як варимо",
        navReviews: "Відгуки",
        navFaq: "Питання",
        cartBtn: "Кошик",
        cartToCatalog: "Перейти до каталогу",
        cartClear: "Очистити кошик",
        heroH1: "Натуральне мило ручної роботи",
        heroBtnCatalog: "Перейти до каталогу",
        heroBtnCity: "Обрати своє місто",
        catalogH2: "Наш асортимент натурального мила",
        catalogHint: "Доставка по всій Україні Новою Поштою",
        reviewsEyebrow: "Відгуки клієнтів",
        reviewsH2: "Що кажуть покупці з різних міст",
        reviewsSub: "Понад 80% клієнтів повертаються за новими сортами та замовляють набори на подарунки",
        citiesH3: "Доставка натурального мила Новою Поштою по містах України:",
        cartTitle: "Ваш кошик",
        cartTotalLabel: "Разом до сплати:",
        checkoutBtn: "Оформити замовлення",
        cityModalTitle: "Оберіть або введіть ваше місто",
        cityModalCustomLabel: "Немає вашого міста у списку? Введіть вручну (підставиться у кошик):",
        cityModalSaveBtn: "Зберегти",
        giftCta: "Обрати сорти для набору"
      }
    },
    ru: {
      inStock: "В наличии",
      outStock: "Закончилось",
      buy: "Купить",
      details: "Подробнее",
      weight: "Вес",
      gr: "г",
      currency: "грн",
      deliveryPrefix: "Доставка:",
      defaultCity: "Николаев",
      changeCity: "изменить город",
      deliveryNP: "Новой Почтой из Николаева",
      emptyCart: "Корзина пока пуста. Выберите натуральное мыло из каталога!",
      minOrderNotice: "Минимальная сумма заказа: {min} грн. Добавьте ещё товаров на {diff} грн.",
      minOrderAlert: "Минимальная сумма заказа составляет {min} грн. Добавьте ещё товаров на {diff} грн.",
      sendingOrder: "Отправляем...",
      orderSent: "Спасибо! Заказ принят. Олег свяжется с вами в ближайшее время.",
      purposes: {
        all: "Все сорта",
        body: "Для тела",
        face: "Для лица",
        hands: "Для рук",
        hair: "Для волос",
        intimate: "Интимная гигиена",
        kids: "Детское",
        candles: "Свечи"
      },
      ui: {
        brandEyebrow: "Интернет-магазин Мыловарыч",
        brandTitle: "Мыло от Олега Карпова",
        brandSub: "Мастерская натурального мыла",
        navCatalog: "Каталог мыла",
        navGuide: "Подбор по типу",
        navProcess: "Как варим",
        navReviews: "Отзывы",
        navFaq: "Вопросы",
        cartBtn: "Корзина",
        cartToCatalog: "Перейти в каталог",
        cartClear: "Очистить корзину",
        heroH1: "Натуральное мыло ручной работы",
        heroBtnCatalog: "Перейти в каталог",
        heroBtnCity: "Выбрать свой город",
        catalogH2: "Наш ассортимент натурального мыла",
        catalogHint: "Доставка по всей Украине Новой Почтой",
        reviewsEyebrow: "Отзывы клиентов",
        reviewsH2: "Что говорят покупатели из разных городов",
        reviewsSub: "Более 80% клиентов возвращаются за новыми сортами и заказывают наборы на подарки",
        citiesH3: "Доставка натурального мыла Новой Почтой по городам Украины:",
        cartTitle: "Ваша корзина",
        cartTotalLabel: "Итого к оплате:",
        checkoutBtn: "Оформить заказ",
        cityModalTitle: "Выберите или введите ваш город",
        cityModalCustomLabel: "Нет вашего города в списке? Введите вручную (подставится в корзину):",
        cityModalSaveBtn: "Сохранить",
        giftCta: "Выбрать сорта для набора"
      }
    },
    en: {
      inStock: "In Stock",
      outStock: "Out of Stock",
      buy: "Buy",
      details: "Details",
      weight: "Weight",
      gr: "g",
      currency: "UAH",
      deliveryPrefix: "Delivery:",
      defaultCity: "Mykolaiv",
      changeCity: "change city",
      deliveryNP: "Nova Poshta from Mykolaiv",
      emptyCart: "Your cart is empty. Choose natural handmade soap from our catalog!",
      minOrderNotice: "Minimum order amount: {min} UAH. Add {diff} UAH more.",
      minOrderAlert: "Minimum order amount is {min} UAH. Add {diff} UAH more to place an order.",
      sendingOrder: "Sending...",
      orderSent: "Thank you! Your order has been received. Oleg will contact you shortly.",
      purposes: {
        all: "All Soaps",
        body: "For Body",
        face: "For Face",
        hands: "For Hands",
        hair: "For Hair",
        intimate: "Intimate Care",
        kids: "Kids & Baby",
        candles: "Candles"
      },
      ui: {
        brandEyebrow: "Mylovarych Online Store",
        brandTitle: "Soap by Oleg Karpov",
        brandSub: "Natural Craft Soap Workshop",
        navCatalog: "Soap Catalog",
        navGuide: "By Skin Type",
        navProcess: "How It's Made",
        navReviews: "Reviews",
        navFaq: "FAQ",
        cartBtn: "Cart",
        cartToCatalog: "Go to Catalog",
        cartClear: "Clear Cart",
        heroH1: "Handmade Natural Craft Soap",
        heroBtnCatalog: "Explore Catalog",
        heroBtnCity: "Select Your City",
        catalogH2: "Our Natural Soap Collection",
        catalogHint: "Fast delivery across Ukraine via Nova Poshta",
        reviewsEyebrow: "Customer Reviews",
        reviewsH2: "What Buyers from Different Cities Say",
        reviewsSub: "Over 80% of customers return for new varieties and order gift sets",
        citiesH3: "Nova Poshta delivery across Ukrainian cities:",
        cartTitle: "Your Shopping Cart",
        cartTotalLabel: "Total to pay:",
        checkoutBtn: "Place Order",
        cityModalTitle: "Select or enter your delivery city",
        cityModalCustomLabel: "City not listed? Enter manually (auto-fills in cart):",
        cityModalSaveBtn: "Save",
        giftCta: "Choose Soaps for Gift Set"
      }
    }
  };

  function T() {
    return I18N_MAP[currentLang] || I18N_MAP.ua;
  }

  function refreshIcons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
      }
    } catch (e) {}
  }

  async function translateStringToEN(str) {
    if (!str || !str.trim()) return "";
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=uk&tl=en&dt=t&q=${encodeURIComponent(str)}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json) && Array.isArray(json[0])) {
          return json[0].map(p => p[0]).join("") || str;
        }
      }
    } catch (e) {}
    return str;
  }

  async function ensureEnglishForProducts() {
    if (currentLang !== "en") return;
    let updated = false;
    for (const p of products) {
      if (!p.nameEN && (p.nameUA || p.nameRU)) {
        p.nameEN = await translateStringToEN(p.nameUA || p.nameRU);
        p.shortDescEN = await translateStringToEN(p.shortDescUA || p.shortDescRU);
        p.aromaEN = await translateStringToEN(p.aromaUA || p.aromaRU);
        updated = true;
      }
    }
    if (updated) {
      renderProducts();
      updateCartUI();
    }
  }

  function initLanguageSwitcher() {
    document.querySelectorAll("[data-set-lang]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const targetLang = btn.dataset.setLang;
        if (targetLang === "en") {
          e.preventDefault();
          currentLang = "en";
          localStorage.setItem("soap_ui_lang", "en");
          applyFullLanguage();
        } else {
          localStorage.setItem("soap_ui_lang", targetLang);
        }
      });
    });
  }

  function applyFullLanguage() {
    const tr = T();
    document.querySelectorAll("[data-set-lang]").forEach(el => {
      el.classList.toggle("active", el.dataset.setLang === currentLang);
    });

    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      if (tr.ui[key]) el.textContent = tr.ui[key];
    });

    document.querySelectorAll("#purpose-filters .filter-chip").forEach(btn => {
      const code = btn.dataset.filter;
      if (tr.purposes[code]) btn.textContent = tr.purposes[code];
    });

    const mergedBlocks = { ...((window.SOAP_CONFIG && window.SOAP_CONFIG.defaultTextBlocks) || {}), ...customBlocks };
    applyTextBlocks(mergedBlocks);

    applySelectedCity();
    renderCitiesLists();
    renderProducts();
    renderReviewsList(reviewsList.length ? reviewsList : FALLBACK_REVIEWS);
    updateCartUI();
    ensureEnglishForProducts();
  }

  function applySelectedCity() {
    const tr = T();
    const savedCity = localStorage.getItem("soap_selected_city");
    const prefixEl = document.getElementById("delivery-prefix-label");
    if (prefixEl) prefixEl.textContent = tr.deliveryPrefix;

    const cityLabel = document.getElementById("current-city-label");
    if (cityLabel) {
      cityLabel.textContent = `${savedCity || tr.defaultCity} (${tr.changeCity})`;
    }

    const delHint = document.getElementById("city-delivery-hint-text");
    if (delHint && PAGE_ID === "index") {
      delHint.textContent = savedCity ? `${tr.deliveryNP} — ${savedCity}` : tr.ui.catalogHint;
    }

    const checkoutCityInput = document.getElementById("checkout-city-input");
    if (checkoutCityInput && savedCity && !checkoutCityInput.value) {
      checkoutCityInput.value = `м. ${savedCity}, Нова Пошта №`;
    }
  }

  function applySiteSettings(settings) {
    if (!settings) return;

    const parsedMin = Number(settings.minOrderAmount);
    if (Number.isFinite(parsedMin) && parsedMin >= 0) {
      minOrderAmount = parsedMin;
    }

    const heroVisualBox = document.getElementById("hero-visual-box");
    const heroSvg = document.getElementById("hero-default-svg");
    let customImg = document.getElementById("hero-custom-img");

    if (heroVisualBox && settings.heroImage) {
      if (heroSvg) heroSvg.style.display = "none";
      if (!customImg) {
        customImg = document.createElement("img");
        customImg.id = "hero-custom-img";
        customImg.alt = "Натуральне мило ручної роботи";
        customImg.style.cssText = "width:100%;height:230px;object-fit:cover;border-radius:12px;margin-bottom:10px;box-shadow:0 8px 20px rgba(0,0,0,0.22);";
        heroVisualBox.insertBefore(customImg, heroVisualBox.firstChild);
      }
      customImg.style.display = "block";
      customImg.src = resolveAssetUrl(settings.heroImage, true);
    } else {
      if (customImg) customImg.style.display = "none";
      if (heroSvg) heroSvg.style.display = "block";
    }

    if (settings.bgImage) {
      const bgUrl = resolveAssetUrl(settings.bgImage, true);
      document.body.style.backgroundImage = `url('${bgUrl}')`;
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundPosition = "center top";
      document.body.style.backgroundRepeat = "no-repeat";
      document.body.classList.add("has-custom-bg");
    } else {
      document.body.style.backgroundImage = "";
      document.body.classList.remove("has-custom-bg");
    }

    if (settings.phoneDisplay) {
      const rawPhone = settings.phoneRaw || settings.phoneDisplay.replace(/[^\d+]/g, "");
      document.querySelectorAll("[data-site-phone]").forEach(el => {
        if (rawPhone) el.href = `tel:${rawPhone}`;
        const span = el.querySelector("span");
        if (span) span.textContent = settings.phoneDisplay;
      });
    }
    if (settings.telegramUrl) {
      document.querySelectorAll("[data-site-tg]").forEach(el => {
        el.href = settings.telegramUrl;
        if (settings.telegramContact) el.title = `Telegram: ${settings.telegramContact}`;
      });
    }
    if (settings.viberUrl) {
      document.querySelectorAll("[data-site-vb]").forEach(el => {
        el.href = settings.viberUrl;
        if (settings.viberPhone) el.title = `Viber: ${settings.viberPhone}`;
      });
    }

    updateCartUI();
  }

  function applyTextBlocks(blocks) {
    if (!blocks) return;
    const suffix = currentLang === "en" ? "EN" : (currentLang === "ru" ? "RU" : "UA");
    document.querySelectorAll("[data-text-slot]").forEach(el => {
      const key = el.dataset.textSlot + suffix;
      if (blocks[key]) {
        el.textContent = blocks[key];
      }
    });
  }

  function applyPageSEOData(data) {
    if (!data || currentLang === "en") return;
    const title = currentLang === "ua" ? data.metaTitleUA : data.metaTitleRU;
    const desc = currentLang === "ua" ? data.metaDescUA : data.metaDescRU;
    const h1 = currentLang === "ua" ? data.h1UA : data.h1RU;
    const delivery = currentLang === "ua" ? data.deliveryUA : data.deliveryRU;
    const seoRaw = currentLang === "ua" ? data.seoTextUA : data.seoTextRU;

    if (title) document.title = title;
    if (desc) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute("content", desc);
    }
    const h1El = document.getElementById("page-h1");
    if (h1 && h1El && !h1El.textContent.trim()) h1El.textContent = h1;

    const delEl = document.getElementById("city-delivery-hint-text");
    if (delivery && delEl && PAGE_ID === "index") delEl.textContent = delivery;

    const seoEl = document.getElementById("seo-dynamic-content");
    const hasCustomSavedSeo = Boolean(data._fromSaved && seoRaw && seoRaw.trim());
    const isSeoBlockEmpty = Boolean(seoEl && !seoEl.innerHTML.trim());
    if (seoEl && (hasCustomSavedSeo || (isSeoBlockEmpty && seoRaw))) {
      const lines = seoRaw.split(/\n+/).map(l => l.trim()).filter(Boolean);
      if (lines.length) {
        const heading = lines[0];
        const paragraphs = lines.slice(1).map(p => `<p>${p.replace(/</g, "&lt;")}</p>`).join("");
        seoEl.innerHTML = `<h2>${heading.replace(/</g, "&lt;")}</h2>${paragraphs}`;
      }
    }
  }

  function renderReviewsList(list) {
    const grid = document.querySelector("#reviews .reviews-grid");
    if (!grid) return;
    const items = (list && list.length) ? list : FALLBACK_REVIEWS;
    reviewsList = items;

    grid.innerHTML = items.map(r => {
      const author = currentLang === "en" ? (r.authorEN || r.authorUA || r.authorRU) : (currentLang === "ru" ? (r.authorRU || r.authorUA) : (r.authorUA || r.authorRU));
      const city = currentLang === "en" ? (r.cityEN || r.cityUA || r.cityRU) : (currentLang === "ru" ? (r.cityRU || r.cityUA) : (r.cityUA || r.cityRU));
      const text = currentLang === "en" ? (r.textEN || r.textUA || r.textRU) : (currentLang === "ru" ? (r.textRU || r.textUA) : (r.textUA || r.textRU));
      const stars = "★".repeat(Math.min(5, Math.max(1, Number(r.rating) || 5)));

      return `
        <div class="review-card">
          <div class="review-stars">${stars}</div>
          <p class="review-text">«${text || ""}»</p>
          <div class="review-author">
            <strong>${author || ""}</strong>
            <span>${city || ""}</span>
          </div>
        </div>
      `;
    }).join("");
  }

  function loadLocalFallback() {
    const cfg = window.SOAP_CONFIG || {};
    let localProds = null;
    let localRevs = null;
    try { localProds = JSON.parse(localStorage.getItem("soap_local_products") || "null"); } catch (e) {}
    try { localRevs = JSON.parse(localStorage.getItem("soap_local_reviews") || "null"); } catch (e) {}

    products = (Array.isArray(localProds) && localProds.length)
      ? localProds
      : ((Array.isArray(cfg.demoProducts) && cfg.demoProducts.length) ? cfg.demoProducts : FALLBACK_PRODUCTS);

    reviewsList = (Array.isArray(localRevs) && localRevs.length)
      ? localRevs
      : ((Array.isArray(cfg.demoReviews) && cfg.demoReviews.length) ? cfg.demoReviews : FALLBACK_REVIEWS);

    try {
      const localBlocks = JSON.parse(localStorage.getItem("soap_local_text_blocks") || "null");
      if (localBlocks) customBlocks = localBlocks;
      const localSettings = JSON.parse(localStorage.getItem("soap_local_settings") || "null");
      if (localSettings) applySiteSettings(localSettings);
      const allLocalSeo = JSON.parse(localStorage.getItem("soap_local_seo") || "{}");
      if (allLocalSeo[PAGE_ID]) {
        applyPageSEOData({ ...allLocalSeo[PAGE_ID], _fromSaved: true });
      } else if (typeof cfg.getDefaultSeoForPage === "function") {
        applyPageSEOData({ ...cfg.getDefaultSeoForPage(PAGE_ID), _fromSaved: false });
      }
    } catch (e) {}

    applyFullLanguage();
  }

  async function initFirebase() {
    loadLocalFallback();

    const cfg = window.SOAP_CONFIG && window.SOAP_CONFIG.firebase;
    if (!cfg || !cfg.apiKey || typeof firebase === "undefined") {
      try { initProductGallery(); } catch (e) {}
      return;
    }

    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(cfg);
      }
      db = firebase.firestore();
      await Promise.allSettled([
        loadProductsFromDB(),
        loadPageSEOFromDB(),
        loadSiteSettingsFromDB(),
        loadTextBlocksFromDB(),
        loadReviewsFromDB(),
        trackVisit()
      ]);
      applyFullLanguage();
      try { initProductGallery(); } catch (e) {}
    } catch (e) {
      console.warn("Firebase fallback:", e);
      try { initProductGallery(); } catch (err) {}
    }
  }

  async function loadSiteSettingsFromDB() {
    if (!db) return;
    const doc = await db.collection("site_settings").doc("main").get();
    if (doc.exists) {
      const data = doc.data();
      localStorage.setItem("soap_local_settings", JSON.stringify(data));
      applySiteSettings(data);
    }
  }

  async function loadTextBlocksFromDB() {
    if (!db) return;
    const doc = await db.collection("site_blocks").doc("landing_text").get();
    if (doc.exists) customBlocks = doc.data();
  }

  async function loadReviewsFromDB() {
    if (!db) return;
    const snap = await db.collection("reviews").orderBy("createdAt", "desc").get();
    if (!snap.empty) {
      reviewsList = snap.docs.map(doc => doc.data());
    }
  }

  async function loadProductsFromDB() {
    if (!db) return;
    const snap = await db.collection("products").orderBy("createdAt", "desc").get();
    if (!snap.empty) {
      products = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
  }

  async function loadPageSEOFromDB() {
    if (!db) return;
    const doc = await db.collection("pages_seo").doc(PAGE_ID).get();
    if (doc.exists) {
      applyPageSEOData({ ...doc.data(), _fromSaved: true });
    } else if (window.SOAP_CONFIG && typeof window.SOAP_CONFIG.getDefaultSeoForPage === "function") {
      applyPageSEOData({ ...window.SOAP_CONFIG.getDefaultSeoForPage(PAGE_ID), _fromSaved: false });
    }
  }

  async function trackVisit() {
    if (!db || /bot|crawl|spider|googlebot/i.test(navigator.userAgent)) return;
    const today = new Date().toISOString().slice(0, 10);
    const visitKey = "soap_visited_" + today;
    if (localStorage.getItem(visitKey)) return;

    try {
      const ref = db.collection("stats_daily").doc(today);
      await ref.set({
        date: today,
        year: today.slice(0, 4),
        month: today.slice(0, 7),
        visitors: firebase.firestore.FieldValue.increment(1),
        [`pages.${PAGE_ID}`]: firebase.firestore.FieldValue.increment(1)
      }, { merge: true });
      localStorage.setItem(visitKey, "1");
    } catch (e) {}
  }

  function renderProducts() {
    const grid = document.getElementById("products-grid");
    const pagBar = document.getElementById("pagination-bar");
    if (!grid) return;

    const sourceList = products.length ? products : FALLBACK_PRODUCTS;
    const tr = T();
    const filtered = activeFilter === "all"
      ? sourceList
      : sourceList.filter(p => Array.isArray(p.purposes) && p.purposes.includes(activeFilter));

    const perPage = (window.SOAP_CONFIG && window.SOAP_CONFIG.itemsPerPage) || 24;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * perPage;
    const pageItems = filtered.slice(startIdx, startIdx + perPage);

    grid.innerHTML = pageItems.map(item => {
      const name = currentLang === "en" ? (item.nameEN || item.nameUA || item.nameRU) : (currentLang === "ru" ? (item.nameRU || item.nameUA) : (item.nameUA || item.nameRU));
      const desc = currentLang === "en" ? (item.shortDescEN || item.shortDescUA || item.shortDescRU) : (currentLang === "ru" ? (item.shortDescRU || item.shortDescUA) : (item.shortDescUA || item.shortDescRU));
      const aroma = currentLang === "en" ? (item.aromaEN || item.aromaUA || item.aromaRU) : (currentLang === "ru" ? (item.aromaRU || item.aromaUA) : (item.aromaUA || item.aromaRU));
      const rawImg = (item.images && item.images[0]) ? item.images[0] : "";
      const img = resolveAssetUrl(rawImg);
      const productUrl = `${PREFIX}${BASE_LANG === "ru" ? "ru/" : ""}${item.slug || item.id}.html`;
      const isAvailable = item.inStock !== false;
      const tagsHtml = (item.purposes || []).slice(0, 3)
        .map(code => `<span class="mini-tag">${tr.purposes[code] || code}</span>`)
        .join("");

      return `
        <article class="product-card">
          <a href="${productUrl}" class="product-img-link">
            ${img ? `<img src="${img}" alt="${name}" loading="lazy">` : ""}
            <span class="stock-badge ${isAvailable ? "" : "out"}">
              ${isAvailable ? tr.inStock : tr.outStock}
            </span>
          </a>
          <div class="product-body">
            <div class="product-tags">${tagsHtml}</div>
            <h3 class="product-title"><a href="${productUrl}">${name}</a></h3>
            <p class="product-desc">${desc || ""}</p>
            <div class="product-meta-line">
              ${item.weight ? `${tr.weight}: ${item.weight} ${tr.gr}` : ""}
              ${aroma ? ` • ${aroma}` : ""}
            </div>
            <div class="product-footer">
              <div class="price-box">
                ${item.oldPrice ? `<span class="old-price">${item.oldPrice} ${tr.currency}</span>` : ""}
                <span class="current-price">${item.price} ${tr.currency}</span>
              </div>
              <div class="product-footer-actions">
                <a href="${productUrl}" class="details-btn">${tr.details}</a>
                <button class="buy-btn" data-add-id="${item.id}" ${isAvailable ? "" : "disabled"}>
                  <i data-lucide="shopping-bag" style="width:16px;height:16px;"></i>
                  <span>${tr.buy}</span>
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");

    if (pagBar) {
      if (totalPages <= 1) {
        pagBar.innerHTML = "";
      } else {
        let buttons = "";
        for (let i = 1; i <= totalPages; i++) {
          buttons += `<button class="page-btn ${i === currentPage ? "active" : ""}" data-page-num="${i}">${i}</button>`;
        }
        pagBar.innerHTML = buttons;
      }
    }

    refreshIcons();
  }

  function initPagination() {
    const pagBar = document.getElementById("pagination-bar");
    if (!pagBar) return;
    pagBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-page-num]");
      if (!btn) return;
      currentPage = Number(btn.dataset.pageNum);
      renderProducts();
      document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  function initFilters() {
    const wrap = document.getElementById("purpose-filters");
    if (!wrap) return;

    if (!wrap.querySelector('[data-filter="candles"]')) {
      const btn = document.createElement("button");
      btn.className = "filter-chip";
      btn.type = "button";
      btn.dataset.filter = "candles";
      btn.textContent = T().purposes.candles;
      wrap.appendChild(btn);
    }

    wrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-chip");
      if (!btn) return;
      wrap.querySelectorAll(".filter-chip").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      currentPage = 1;
      renderProducts();
    });
  }

  function initExtraSections() {
    document.querySelectorAll("[data-jump-filter]").forEach(card => {
      card.onclick = () => {
        const filterCode = card.dataset.jumpFilter;
        const wrap = document.getElementById("purpose-filters");
        if (wrap) {
          wrap.querySelectorAll(".filter-chip").forEach(b => {
            b.classList.toggle("active", b.dataset.filter === filterCode);
          });
        }
        activeFilter = filterCode;
        currentPage = 1;
        renderProducts();
        document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
      };
    });

    document.querySelectorAll(".faq-q").forEach(btn => {
      btn.onclick = () => {
        btn.closest(".faq-item")?.classList.toggle("open");
      };
    });
  }

  function getCityTitle(c) {
    if (currentLang === "en") return c.en || c.ua;
    if (currentLang === "ru") return c.ru;
    return c.ua;
  }

  function renderCitiesLists(query = "") {
    const cities = (window.SOAP_CONFIG && window.SOAP_CONFIG.cities) || [];
    const footerList = document.getElementById("footer-cities-list");
    const modalGrid = document.getElementById("city-modal-grid");
    const getCityUrl = (slug) => `${PREFIX}${BASE_LANG === "ru" ? "ru/" : ""}${slug}.html`;

    if (footerList) {
      footerList.innerHTML = cities.map(c =>
        `<a href="${getCityUrl(c.slug)}">${getCityTitle(c)}</a>`
      ).join("");
    }

    if (modalGrid) {
      const q = query.trim().toLowerCase();
      const list = cities.filter(c =>
        c.ua.toLowerCase().includes(q) || c.ru.toLowerCase().includes(q) || (c.en && c.en.toLowerCase().includes(q))
      );
      modalGrid.innerHTML = list.map(c => {
        const name = getCityTitle(c);
        return `<a href="${getCityUrl(c.slug)}" data-select-city="${name}">${name}</a>`;
      }).join("");
    }
  }

  function initCities() {
    const modalGrid = document.getElementById("city-modal-grid");
    const searchInput = document.getElementById("city-search-input");
    const customInput = document.getElementById("custom-city-input");
    const customSaveBtn = document.getElementById("custom-city-save");
    const overlay = document.getElementById("city-modal-overlay");

    renderCitiesLists();

    if (searchInput) {
      searchInput.addEventListener("input", (e) => renderCitiesLists(e.target.value));
    }

    if (modalGrid) {
      modalGrid.addEventListener("click", (e) => {
        const link = e.target.closest("[data-select-city]");
        if (link) {
          localStorage.setItem("soap_selected_city", link.dataset.selectCity);
        }
      });
    }

    function saveCustomCity() {
      if (!customInput) return;
      const val = customInput.value.trim();
      if (!val) return;
      localStorage.setItem("soap_selected_city", val);
      const checkoutCityInput = document.getElementById("checkout-city-input");
      if (checkoutCityInput) {
        checkoutCityInput.value = `м. ${val}, Нова Пошта №`;
      }
      applySelectedCity();
      overlay?.classList.remove("open");
    }

    if (customSaveBtn) customSaveBtn.addEventListener("click", saveCustomCity);
    if (customInput) {
      customInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveCustomCity();
        }
      });
    }

    document.querySelectorAll("[data-open-city-modal]").forEach(btn => {
      btn.addEventListener("click", () => overlay && overlay.classList.add("open"));
    });
    document.querySelectorAll("[data-close-city-modal]").forEach(btn => {
      btn.addEventListener("click", () => overlay && overlay.classList.remove("open"));
    });
  }

  function saveCart() {
    try {
      localStorage.setItem("soap_cart", JSON.stringify(cart));
    } catch (e) {}
    updateCartUI();
  }

  function addToCart(id) {
    let item = products.find(p => p.id === id || p.slug === id);
    if (!item && window.SOAP_CONFIG && Array.isArray(window.SOAP_CONFIG.demoProducts)) {
      item = window.SOAP_CONFIG.demoProducts.find(p => p.id === id || p.slug === id);
    }
    if (!item) {
      item = FALLBACK_PRODUCTS.find(p => p.id === id || p.slug === id);
    }
    if (!item) {
      const slugFallback = id || PAGE_ID.replace(/^product-/, "");
      const h1Text = document.querySelector("h1")?.textContent?.trim() || slugFallback;
      const priceMatch = document.body.innerText.match(/(\d+)\s*грн/);
      item = {
        id: slugFallback,
        nameUA: h1Text,
        nameRU: h1Text,
        nameEN: h1Text,
        price: priceMatch ? Number(priceMatch[1]) : 100,
        images: [document.querySelector("main img")?.getAttribute("src") || ""]
      };
    }

    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: item.id,
        nameUA: item.nameUA,
        nameRU: item.nameRU,
        nameEN: item.nameEN || item.nameUA,
        price: Number(item.price) || 100,
        image: resolveAssetUrl((item.images && item.images[0]) || ""),
        qty: 1
      });
    }
    saveCart();
    openCart();
  }

  function clearCart() {
    cart = [];
    saveCart();
  }

  function goToCatalogFromCart() {
    closeCart();
    const homeUrl = `${PREFIX}${BASE_LANG === "ru" ? "ru/" : ""}index.html#catalog`;
    const catEl = document.getElementById("catalog");
    if (catEl) {
      catEl.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = homeUrl;
    }
  }

  function updateMinOrderUI(total) {
    const cartFoot = document.querySelector(".cart-foot");
    if (!cartFoot || isSubmittingOrder) return;

    let noticeEl = document.getElementById("min-order-notice");
    if (!noticeEl) {
      noticeEl = document.createElement("div");
      noticeEl.id = "min-order-notice";
      noticeEl.style.cssText = "padding:8px 10px;border-radius:8px;font-size:0.8rem;font-weight:700;margin-bottom:8px;border:1px solid #e6c675;background:#fff8e6;color:#6e4706;display:none;";
      const formEl = document.getElementById("checkout-form");
      if (formEl) cartFoot.insertBefore(noticeEl, formEl);
    }

    const submitBtn = document.querySelector("#checkout-form button[type='submit']");
    const tr = T();

    if (!cart.length || minOrderAmount <= 0 || total >= minOrderAmount) {
      noticeEl.style.display = "none";
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = "";
      }
      return;
    }

    const diff = Math.max(0, minOrderAmount - total);
    noticeEl.textContent = tr.minOrderNotice
      .replace("{min}", String(minOrderAmount))
      .replace("{diff}", String(diff));
    noticeEl.style.display = "block";

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = "0.55";
    }
  }

  function updateCartUI() {
    const tr = T();
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    document.querySelectorAll(".cart-badge").forEach(el => el.textContent = count);
    const totalEl = document.getElementById("cart-total-sum");
    if (totalEl) totalEl.textContent = `${total} ${tr.currency}`;

    updateMinOrderUI(total);

    const itemsBox = document.getElementById("cart-items-box");
    if (!itemsBox) return;

    if (!cart.length) {
      itemsBox.innerHTML = `<p style="color:var(--text-muted);text-align:center;margin-top:24px;">${tr.emptyCart}</p>`;
      return;
    }

    itemsBox.innerHTML = cart.map((item, idx) => {
      const title = currentLang === "en" ? (item.nameEN || item.nameUA) : (currentLang === "ru" ? item.nameRU : item.nameUA);
      return `
        <div class="cart-item">
          <img src="${resolveAssetUrl(item.image)}" alt="">
          <div class="cart-item-info">
            <div class="cart-item-title">${title}</div>
            <div style="font-size:0.88rem;color:var(--primary);font-weight:700;">${item.price * item.qty} ${tr.currency}</div>
            <div class="cart-qty">
              <button type="button" data-cart-dec="${idx}">−</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-inc="${idx}">+</button>
              <button type="button" data-cart-del="${idx}" style="margin-left:8px;color:var(--danger);">✕</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  function openCart() {
    try {
      applySelectedCity();
      updateCartUI();
    } catch (e) {}
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    if (drawer) drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    refreshIcons();
  }

  function closeCart() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
  }

  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open-cart]");
    if (openBtn) {
      e.preventDefault();
      openCart();
      return;
    }
    if (e.target.closest("[data-close-cart]")) {
      e.preventDefault();
      closeCart();
    }
  });

  function withTimeout(promise, ms = 4500) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
    ]);
  }

  function initCartEvents() {
    document.addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-add-id]");
      if (addBtn) {
        e.preventDefault();
        addToCart(addBtn.dataset.addId);
        return;
      }

      if (e.target.closest("[data-clear-cart]")) {
        clearCart();
        return;
      }
      if (e.target.closest("[data-cart-catalog]")) {
        goToCatalogFromCart();
        return;
      }

      const dec = e.target.closest("[data-cart-dec]");
      if (dec) {
        const i = Number(dec.dataset.cartDec);
        if (cart[i].qty > 1) cart[i].qty -= 1;
        else cart.splice(i, 1);
        saveCart();
      }

      const inc = e.target.closest("[data-cart-inc]");
      if (inc) {
        cart[Number(inc.dataset.cartInc)].qty += 1;
        saveCart();
      }

      const del = e.target.closest("[data-cart-del]");
      if (del) {
        cart.splice(Number(del.dataset.cartDel), 1);
        saveCart();
      }
    });

    const form = document.getElementById("checkout-form");
    if (form) {
      form.addEventListener("focusin", (e) => {
        const input = e.target.closest("input");
        if (input && window.innerWidth <= 768) {
          setTimeout(() => {
            try {
              input.scrollIntoView({ behavior: "smooth", block: "center" });
            } catch (err) {}
          }, 220);
        }
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSubmittingOrder || !cart.length) return;

        const totalSum = cart.reduce((s, i) => s + i.price * i.qty, 0);
        if (minOrderAmount > 0 && totalSum < minOrderAmount) {
          const diff = Math.max(0, minOrderAmount - totalSum);
          alert(
            T().minOrderAlert
              .replace("{min}", String(minOrderAmount))
              .replace("{diff}", String(diff))
          );
          updateCartUI();
          return;
        }

        isSubmittingOrder = true;
        const submitBtn = form.querySelector("button[type='submit']");
        const tr = T();
        const prevBtnText = submitBtn ? submitBtn.textContent : "";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.style.opacity = "0.65";
          submitBtn.textContent = tr.sendingOrder;
        }

        const formData = new FormData(form);
        const order = {
          customerName: String(formData.get("name") || "").trim(),
          phone: String(formData.get("phone") || "").trim(),
          city: String(formData.get("city") || "").trim(),
          comment: String(formData.get("comment") || "").trim(),
          items: cart.slice(),
          total: totalSum,
          page: PAGE_ID,
          lang: currentLang,
          status: "new",
          createdAt: new Date().toISOString()
        };

        try {
          const localOrders = JSON.parse(localStorage.getItem("soap_local_orders") || "[]");
          localOrders.unshift(order);
          localStorage.setItem("soap_local_orders", JSON.stringify(localOrders.slice(0, 100)));
        } catch (err) {}

        const tasks = [];

        if (db) {
          tasks.push(withTimeout(db.collection("orders").add(order), 4500));
        }

        const ejs = window.SOAP_CONFIG && window.SOAP_CONFIG.emailjs;
        const recipients = (window.SOAP_CONFIG && window.SOAP_CONFIG.orderEmails) || ["olegkarpov078@gmail.com", "Novikov666kherson@gmail.com"];
        if (ejs && ejs.publicKey && ejs.serviceId && ejs.templateId && typeof emailjs !== "undefined") {
          const itemsText = order.items
            .map(i => `${i.nameUA} x ${i.qty} шт. = ${i.price * i.qty} грн`)
            .join("\n");

          for (const emailAddr of recipients) {
            tasks.push(
              withTimeout(
                emailjs.send(ejs.serviceId, ejs.templateId, {
                  to_email: emailAddr,
                  customer_name: order.customerName,
                  customer_phone: order.phone,
                  customer_city: order.city,
                  order_items: itemsText,
                  order_total: order.total + " грн",
                  comment: order.comment
                }, ejs.publicKey),
                4500
              )
            );
          }
        }

        if (tasks.length) {
          await Promise.allSettled(tasks);
        }

        cart = [];
        saveCart();
        form.reset();
        closeCart();
        isSubmittingOrder = false;

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = "";
          submitBtn.textContent = prevBtnText || T().ui.checkoutBtn;
        }

        alert(T().orderSent);
      });
    }
  }

  function initMobileMenu() {
    const btn = document.getElementById("burger-btn");
    const nav = document.getElementById("main-nav");
    if (btn && nav) {
      btn.addEventListener("click", () => nav.classList.toggle("open"));
      nav.querySelectorAll("a").forEach(a => {
        a.addEventListener("click", () => nav.classList.remove("open"));
      });
    }
  }

  function initScrollTopButton() {
    let btn = document.getElementById("scroll-top-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "scroll-top-btn";
      btn.className = "scroll-top-btn";
      btn.type = "button";
      btn.title = "Вгору / Наверх";
      btn.setAttribute("aria-label", "Scroll to top");
      btn.innerHTML = `<i data-lucide="arrow-up" style="width:20px;height:20px;"></i>`;
      document.body.appendChild(btn);
      refreshIcons();
    }

    const toggleVisibility = () => {
      if (window.scrollY > 360) btn.classList.add("visible");
      else btn.classList.remove("visible");
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    toggleVisibility();
  }

  function initReviewModal() {
    const reviewsSection = document.getElementById("reviews");
    if (!reviewsSection) return;

    const isRu = currentLang === "ru";
    const isEn = currentLang === "en";
    const btnText = isEn ? "Leave a Review" : (isRu ? "Оставить отзыв" : "Залишити відгук");

    let openBtn = document.getElementById("open-review-modal-btn");
    if (!openBtn) {
      const head = reviewsSection.querySelector(".section-center-head") || reviewsSection.querySelector(".container");
      if (head) {
        const wrap = document.createElement("div");
        wrap.style.marginTop = "14px";
        wrap.innerHTML = `
          <button type="button" class="btn btn-outline" id="open-review-modal-btn">
            <i data-lucide="message-square-plus" style="width:18px;height:18px;"></i>
            <span>${btnText}</span>
          </button>
        `;
        head.appendChild(wrap);
        openBtn = document.getElementById("open-review-modal-btn");
        refreshIcons();
      }
    }

    let overlay = document.getElementById("review-modal-overlay");
    if (!overlay) {
      const savedCity = localStorage.getItem("soap_selected_city") || (isRu ? "Николаев" : "Миколаїв");
      const modalTitle = isEn ? "Leave a Review" : (isRu ? "Оставить отзыв о мыле" : "Залишити відгук про мило");
      const namePh = isEn ? "Your name (e.g. Anna K.)" : (isRu ? "Ваше имя (например, Анна К.)" : "Ваше ім'я (наприклад, Анна К.)");
      const cityPh = isEn ? "Your city" : (isRu ? "Ваш город" : "Ваше місто");
      const textPh = isEn ? "Write which soap you tried and how you liked it..." : (isRu ? "Напишите, какой сорт попробовали и как он вам подошёл..." : "Напишіть, який сорт спробували та як він вам підійшов...");
      const submitText = isEn ? "Submit Review" : (isRu ? "Отправить отзыв" : "Надіслати відгук");

      overlay = document.createElement("div");
      overlay.className = "overlay";
      overlay.id = "review-modal-overlay";
      overlay.innerHTML = `
        <div class="modal">
          <div class="modal-head">
            <strong>${modalTitle}</strong>
            <button class="close-modal" type="button" id="close-review-modal-btn" aria-label="Close">
              <i data-lucide="x"></i>
            </button>
          </div>
          <form id="leave-review-form" style="display:flex;flex-direction:column;gap:12px;">
            <input type="text" name="author" required placeholder="${namePh}" style="padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;">
            <input type="text" name="city" value="${savedCity}" required placeholder="${cityPh}" style="padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;">
            <select name="rating" style="padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;background:#fff;">
              <option value="5">★★★★★ (5 / 5)</option>
              <option value="4">★★★★☆ (4 / 5)</option>
            </select>
            <textarea name="text" required rows="4" placeholder="${textPh}" style="padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;resize:vertical;"></textarea>
            <button type="submit" class="btn btn-primary">${submitText}</button>
          </form>
        </div>
      `;
      document.body.appendChild(overlay);
      refreshIcons();
    }

    if (overlay.dataset.bound === "1") return;
    overlay.dataset.bound = "1";

    const closeBtn = document.getElementById("close-review-modal-btn");
    const form = document.getElementById("leave-review-form");

    if (openBtn) {
      openBtn.addEventListener("click", () => overlay.classList.add("open"));
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", () => overlay.classList.remove("open"));
    }
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.classList.remove("open");
    });

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const author = String(fd.get("author") || "").trim();
        const city = String(fd.get("city") || "").trim();
        const text = String(fd.get("text") || "").trim();
        const rating = Number(fd.get("rating") || 5);
        if (!author || !text) return;

        const newRev = {
          authorUA: author,
          authorRU: author,
          authorEN: author,
          cityUA: city,
          cityRU: city,
          cityEN: city,
          rating,
          textUA: text,
          textRU: text,
          textEN: text,
          createdAt: new Date().toISOString()
        };

        try {
          const saved = JSON.parse(localStorage.getItem("soap_local_reviews") || "[]");
          saved.unshift(newRev);
          localStorage.setItem("soap_local_reviews", JSON.stringify(saved.slice(0, 50)));
        } catch (err) {}

        if (db) {
          try {
            await withTimeout(db.collection("reviews").add(newRev), 4500);
          } catch (err) {}
        }

        reviewsList.unshift(newRev);
        renderReviewsList(reviewsList);
        form.reset();
        overlay.classList.remove("open");
        alert(currentLang === "ru" ? "Спасибо! Ваш отзыв добавлен." : "Дякуємо! Ваш відгук додано.");
      });
    }
  }

  function initProductGallery() {
    if (!PAGE_ID.startsWith("product-")) return;

    const mainImg = document.querySelector(".product-gallery img, .product-photo img, main .gallery img, main img");
    if (!mainImg) return;

    const slug = PAGE_ID.replace(/^product-/, "");
    const item = products.find(p => p.slug === slug || p.id === slug)
      || ((window.SOAP_CONFIG && window.SOAP_CONFIG.demoProducts) || []).find(p => p.slug === slug || p.id === slug);

    const rawImages = (item && Array.isArray(item.images) && item.images.length)
      ? item.images.filter(Boolean)
      : Array.from(document.querySelectorAll(".product-gallery img, .product-thumbs img, .thumb-img"))
          .map(img => img.getAttribute("src"))
          .filter(Boolean);

    const uniqueImages = Array.from(new Set(rawImages.map(src => resolveAssetUrl(src))));
    if (uniqueImages.length < 2) return;

    const wrap = mainImg.parentElement;
    if (!wrap || wrap.dataset.galleryInit === "1") return;
    wrap.dataset.galleryInit = "1";
    wrap.classList.add("pg-gallery-wrap");

    let idx = 0;
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "pg-nav-btn pg-prev";
    prevBtn.setAttribute("aria-label", "Предыдущее фото");
    prevBtn.innerHTML = "&#10094;";

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "pg-nav-btn pg-next";
    nextBtn.setAttribute("aria-label", "Следующее фото");
    nextBtn.innerHTML = "&#10095;";

    const counter = document.createElement("div");
    counter.className = "pg-counter";

    function showSlide(n) {
      idx = (n + uniqueImages.length) % uniqueImages.length;
      mainImg.src = uniqueImages[idx];
      counter.textContent = `${idx + 1} / ${uniqueImages.length}`;
    }

    prevBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      showSlide(idx - 1);
    });
    nextBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      showSlide(idx + 1);
    });

    wrap.appendChild(prevBtn);
    wrap.appendChild(nextBtn);
    wrap.appendChild(counter);
    showSlide(0);
  }

  function boot() {
    products = FALLBACK_PRODUCTS.slice();
    reviewsList = FALLBACK_REVIEWS.slice();
    refreshIcons();
    try { initLanguageSwitcher(); } catch (e) {}
    try { initFilters(); } catch (e) {}
    try { initExtraSections(); } catch (e) {}
    try { initPagination(); } catch (e) {}
    try { initCities(); } catch (e) {}
    try { initCartEvents(); } catch (e) {}
    try { initMobileMenu(); } catch (e) {}
    try { initScrollTopButton(); } catch (e) {}
    try { initReviewModal(); } catch (e) {}
    renderProducts();
    renderReviewsList(reviewsList);
    try { updateCartUI(); } catch (e) {}
    initFirebase();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
