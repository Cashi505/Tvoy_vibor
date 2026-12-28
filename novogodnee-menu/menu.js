/* =========================================================
   «Твой Выбор» — Новогоднее меню, весовая корзина и предзаказ
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const money = n => Number(n || 0).toLocaleString('ru-RU').replace(/\s+/g, '\u00a0') + '\u00a0₽';

  const MIN_WEIGHT_G = 800;
  const MIN_HOT_WEIGHT_G = 1200;
  const STEP_WEIGHT_G = 100;
  const MAX_WEIGHT_G = 5000;
  const MIN_ORDER_LEAD_DAYS = 2;
  const MAX_DELIVERY_DATE = '2027-01-15';
  const minWeight = dish => dish.cat === 'hot' ? MIN_HOT_WEIGHT_G : MIN_WEIGHT_G;

  const DISHES = [
    { id: 'shuba', cat: 'salads', catLabel: 'Салат', name: 'Сельдь под шубой в рулете', price100: 159, priceKg: 1590 },
    { id: 'olivie-govyadina', cat: 'salads', catLabel: 'Салат', name: 'Салат «Оливье» с говядиной в рулете', price100: 149, priceKg: 1490 },
    { id: 'cezar-krevetka', cat: 'salads', catLabel: 'Салат', name: 'Цезарь с креветкой', price100: 199, priceKg: 1990 },
    { id: 'holodec', cat: 'salads', catLabel: 'Холодная закуска', name: 'Холодец по-домашнему', price100: 129, priceKg: 1290 },
    { id: 'zharkoe', cat: 'hot', catLabel: 'Горячее', name: 'Домашнее жаркое с говядиной', price100: 259, priceKg: 2590 },
    { id: 'utinye-okorochka', cat: 'hot', catLabel: 'Горячее', name: 'Утиные окорочка в брусничном соусе', price100: 399, priceKg: 3990 },
    { id: 'rulet-griby', cat: 'hot', catLabel: 'Горячее', name: 'Куриный рулет с грибами и сыром', price100: 229, priceKg: 2290 }
  ];

  const DISH_MAP = Object.fromEntries(DISHES.map(d => [d.id, d]));

  const INSTAGRAM_BY_CITY = {
    'Сургут': 'https://instagram.com/tvoivibor_surgut?utm_medium=copy_link',
    'Нефтеюганск': 'https://instagram.com/tvoivibor_nefteugansk?utm_medium=copy_link'
  };

  const MONTHS_RU = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];

  const CART_KEY = 'tv_ny_cart_v2';
  const state = {
    city: 'Сургут',
    cat: 'all',
    cart: loadCart()
  };

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
      const clean = {};
      Object.keys(parsed).forEach(id => {
        const grams = Number(parsed[id]);
        if (
          DISH_MAP[id] &&
          Number.isInteger(grams) &&
          grams >= minWeight(DISH_MAP[id]) &&
          grams <= MAX_WEIGHT_G &&
          grams % STEP_WEIGHT_G === 0
        ) {
          clean[id] = grams;
        }
      });
      return clean;
    } catch (_) {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch (_) {}
  }

  function plural(n, one, few, many) {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatWeight(grams) {
    if (grams >= 1000) {
      return `${(grams / 1000).toFixed(1).replace('.0', '').replace('.', ',')} кг`;
    }
    return `${grams} г`;
  }

  function dishSum(dish, grams) {
    return Math.round((grams / 100) * dish.price100);
  }

  function cartItems() {
    return DISHES
      .filter(d => (state.cart[d.id] || 0) >= minWeight(d))
      .map(d => ({ dish: d, grams: state.cart[d.id] }));
  }

  function cartTotals() {
    const totals = cartItems().reduce((acc, item) => {
      acc.positions += 1;
      acc.weight += item.grams;
      acc.sum += dishSum(item.dish, item.grams);
      return acc;
    }, { positions: 0, weight: 0, sum: 0, prepayment: 0 });
    totals.prepayment = Math.round(totals.sum * 0.5);
    return totals;
  }

  function setDishWeight(id, nextGrams) {
    if (!DISH_MAP[id]) return;
    const minimum = minWeight(DISH_MAP[id]);
    if (!Number.isFinite(nextGrams) || nextGrams < minimum) {
      delete state.cart[id];
    } else {
      const rounded = Math.round(nextGrams / STEP_WEIGHT_G) * STEP_WEIGHT_G;
      state.cart[id] = Math.min(MAX_WEIGHT_G, Math.max(minimum, rounded));
    }
    saveCart();
    renderGrid();
    renderCart();
    if (!modal.hidden) renderModalCart();
  }

  /* =======================================================
     ШАПКА, ГОРОД И МОБИЛЬНОЕ МЕНЮ
     ======================================================= */
  const hdr = $('#hdr');
  window.addEventListener('scroll', () => {
    hdr.classList.toggle('hdr--stuck', window.scrollY > 8);
  }, { passive: true });

  const cityBox = $('#city');
  const cityBtn = $('.city__btn', cityBox);
  const cityList = $('.city__list', cityBox);
  const cityName = $('#cityName');
  const nyCityNotice = $('#nyCityNotice');
  const nyCartCityWarn = $('#nyCartCityWarn');
  const nyCitySelect = $('#nyCitySelect');
  const ftrInstagram = $('#ftrInstagram');

  function toggleCity(open) {
    cityList.hidden = !open;
    cityBtn.setAttribute('aria-expanded', String(open));
  }

  function syncCityWarn(city) {
    const isUygansk = city === 'Нефтеюганск';
    if (nyCityNotice) nyCityNotice.hidden = !isUygansk;
    if (nyCartCityWarn) nyCartCityWarn.hidden = !isUygansk;
  }

  function applyCityLinks(city) {
    $$('[data-city-link]').forEach(link => {
      const base = link.dataset.cityLink || '/';
      if (city === 'Нефтеюганск') {
        const parts = base.split('#');
        const path = parts[0] || '/';
        const hash = parts[1] ? '#' + parts[1] : '';
        link.href = `${path}?city=${encodeURIComponent(city)}${hash}`;
      } else {
        link.href = base;
      }
    });
  }

  function selectCity(city) {
    if (!INSTAGRAM_BY_CITY[city]) return;
    state.city = city;
    cityName.textContent = city;
    if (nyCitySelect) nyCitySelect.value = 'Сургут';
    if (ftrInstagram) ftrInstagram.href = INSTAGRAM_BY_CITY[city];
    syncCityWarn(city);
    $$('[data-city]', cityList).forEach(opt => {
      opt.setAttribute('aria-selected', String(opt.dataset.city === city));
    });
    applyCityLinks(city);
    try {
      const url = new URL(location.href);
      if (city === 'Нефтеюганск') url.searchParams.set('city', city);
      else url.searchParams.delete('city');
      history.replaceState(null, '', url.toString());
    } catch (_) {}
  }

  cityBtn.addEventListener('click', () => toggleCity(cityList.hidden));
  cityList.addEventListener('click', e => {
    const opt = e.target.closest('[data-city]');
    if (!opt) return;
    selectCity(opt.dataset.city);
    toggleCity(false);
  });
  document.addEventListener('click', e => {
    if (!cityBox.contains(e.target)) toggleCity(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !cityList.hidden) {
      toggleCity(false);
      cityBtn.focus();
    }
  });

  const burger = $('#burger');
  const nav = $('#nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', e => {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* =======================================================
     КАТАЛОГ БЛЮД И ВЕСОВАЯ КОРЗИНА
     ======================================================= */
  const nyGrid = $('#nyGrid');
  const nyTabs = $('#nyTabs');
  const nyCartList = $('#nyCartList');
  const nyCartEmpty = $('#nyCartEmpty');
  const nyCartTotals = $('#nyCartTotals');
  const nyClearCart = $('#nyClearCart');
  const nyCartCount = $('#nyCartCount');
  const nyCartWeight = $('#nyCartWeight');
  const nyCartSum = $('#nyCartSum');
  const nyCartPrepay = $('#nyCartPrepay');
  const nyCartOpenModal = $('#nyCartOpenModal');
  const nyHeaderCartBtn = $('#nyHeaderCartBtn');
  const nyHeaderCount = $('#nyHeaderCount');
  const nyMobileBar = $('#nyMobileBar');
  const nyBarCount = $('#nyBarCount');
  const nyBarSum = $('#nyBarSum');
  const nyMobileBarBtn = $('#nyMobileBarBtn');

  function renderGrid() {
    const items = state.cat === 'all' ? DISHES : DISHES.filter(d => d.cat === state.cat);
    nyGrid.innerHTML = items.map((d, idx) => {
      const grams = state.cart[d.id] || 0;
      const loading = idx < 4 ? 'eager' : 'lazy';
      const id = escapeHtml(d.id);
      const itemSum = grams > 0 ? dishSum(d, grams) : 0;
      const minimum = minWeight(d);
      const quickWeight = d.cat === 'hot' ? 1500 : 1000;
      const presets = d.cat === 'hot' ? [minimum, quickWeight, 2000] : [minimum, quickWeight, 1500];
      return `
        <article class="ny-card${grams > 0 ? ' is-in-cart' : ''}" id="dish-${id}" data-id="${id}" data-cat="${escapeHtml(d.cat)}">
          <div class="ny-card__pic">
            <img src="/assets/new-year/${id}.webp?v=${d.id === 'cezar-krevetka' ? '20261212c' : '20261212b'}" alt="${escapeHtml(d.name)}" width="600" height="600" loading="${loading}">
            ${grams > 0 ? `<span class="ny-card__badge" aria-label="В корзине: ${formatWeight(grams)}">${formatWeight(grams)}</span>` : ''}
          </div>
          <div class="ny-card__body">
            <span class="ny-card__cat">${escapeHtml(d.catLabel)}</span>
            <h2 class="ny-card__name">${escapeHtml(d.name)}</h2>
            <div class="ny-card__prices">
              <strong class="ny-card__price">${money(d.price100)}<span> / 100 г</span></strong>
              <span class="ny-card__price-kg">${money(d.priceKg)} / 1 кг</span>
            </div>
            <p class="ny-card__min">Заказ от ${formatWeight(minimum)}, шаг 100 г</p>
            ${grams > 0 ? `
              <div class="ny-card__ctrl">
                <div class="ny-stepper" role="group" aria-label="Вес: ${escapeHtml(d.name)}">
                  <button class="ny-step-btn" type="button" data-step-dec="${id}" aria-label="Уменьшить на 100 г">&minus;</button>
                  <span class="ny-step-qty">${formatWeight(grams)}</span>
                  <button class="ny-step-btn" type="button" data-step-inc="${id}" aria-label="Увеличить на 100 г">+</button>
                </div>
                <div class="ny-presets" role="group" aria-label="Быстрый выбор веса">
                  ${presets.map(g => `<button class="ny-preset${grams === g ? ' is-on' : ''}" type="button" data-set-weight="${id}" data-grams="${g}">${formatWeight(g)}</button>`).join('')}
                </div>
                <p class="ny-card__subsum">В заказе: <b>${money(itemSum)}</b></p>
              </div>
            ` : `
              <div class="ny-card__actions">
                <button class="btn btn--primary ny-add" type="button" data-set-weight="${id}" data-grams="${minimum}">Выбрать ${formatWeight(minimum)}</button>
                <button class="ny-quick-kg" type="button" data-set-weight="${id}" data-grams="${quickWeight}">${formatWeight(quickWeight)}</button>
              </div>
            `}
          </div>
        </article>
      `;
    }).join('');
  }

  function renderCart() {
    const items = cartItems();
    const totals = cartTotals();
    const hasItems = items.length > 0;

    nyCartEmpty.hidden = hasItems;
    nyCartList.hidden = !hasItems;
    nyCartTotals.hidden = !hasItems;
    nyClearCart.hidden = !hasItems;
    nyCartOpenModal.disabled = !hasItems;

    if (nyHeaderCount) {
      nyHeaderCount.hidden = !hasItems;
      nyHeaderCount.textContent = String(totals.positions);
    }

    if (nyMobileBar) {
      nyMobileBar.hidden = !hasItems;
      document.body.classList.toggle('has-ny-bar', hasItems);
      nyBarCount.textContent = `${totals.positions} ${plural(totals.positions, 'блюдо', 'блюда', 'блюд')} · ${formatWeight(totals.weight)}`;
      nyBarSum.textContent = money(totals.sum);
    }

    if (!hasItems) {
      nyCartList.innerHTML = '';
      return;
    }

    nyCartList.innerHTML = items.map(({ dish, grams }) => {
      const id = escapeHtml(dish.id);
      const itemSum = dishSum(dish, grams);
      return `
        <li class="ny-cart__item">
          <div>
            <p class="ny-cart__item-name">${escapeHtml(dish.name)}</p>
            <p class="ny-cart__item-sub">${formatWeight(grams)} &times; ${money(dish.price100)}/100 г = <b>${money(itemSum)}</b></p>
          </div>
          <div class="ny-cart__item-ctrl">
            <div class="ny-stepper">
              <button class="ny-step-btn" type="button" data-step-dec="${id}" aria-label="Уменьшить на 100 г">&minus;</button>
              <span class="ny-step-qty">${formatWeight(grams)}</span>
              <button class="ny-step-btn" type="button" data-step-inc="${id}" aria-label="Увеличить на 100 г">+</button>
            </div>
            <button class="ny-cart__del" type="button" data-del="${id}" aria-label="Удалить ${escapeHtml(dish.name)}">&times;</button>
          </div>
        </li>
      `;
    }).join('');

    nyCartCount.textContent = `${totals.positions} ${plural(totals.positions, 'блюдо', 'блюда', 'блюд')}`;
    nyCartWeight.textContent = formatWeight(totals.weight);
    nyCartSum.textContent = money(totals.sum);
    if (nyCartPrepay) nyCartPrepay.textContent = money(totals.prepayment);
  }

  nyTabs.addEventListener('click', e => {
    const tab = e.target.closest('[data-cat]');
    if (!tab) return;
    state.cat = tab.dataset.cat;
    $$('[data-cat]', nyTabs).forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', String(on));
    });
    renderGrid();
  });

  function handleWeightClick(e) {
    const setBtn = e.target.closest('[data-set-weight]');
    if (setBtn) {
      setDishWeight(setBtn.dataset.setWeight, Number(setBtn.dataset.grams));
      return;
    }
    const incBtn = e.target.closest('[data-step-inc]');
    if (incBtn) {
      const id = incBtn.dataset.stepInc;
      setDishWeight(id, (state.cart[id] || 0) + STEP_WEIGHT_G);
      return;
    }
    const decBtn = e.target.closest('[data-step-dec]');
    if (decBtn) {
      const id = decBtn.dataset.stepDec;
      setDishWeight(id, (state.cart[id] || 0) - STEP_WEIGHT_G);
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      setDishWeight(delBtn.dataset.del, 0);
    }
  }

  nyGrid.addEventListener('click', handleWeightClick);
  nyCartList.addEventListener('click', handleWeightClick);
  nyClearCart.addEventListener('click', () => {
    state.cart = {};
    saveCart();
    renderGrid();
    renderCart();
  });

  /* =======================================================
     МОДАЛЬНОЕ ОКНО ПРЕДЗАКАЗА, ДАТА И ОТПРАВКА НА /api/order.php
     ======================================================= */
  const modal = $('#nyOrderModal');
  const modalDialog = modal ? $('.modal__dialog', modal) : null;
  const modalTitle = $('#nyModalTitle');
  const modalSub = modal ? $('.modal__sub', modal) : null;
  const modalCart = $('#nyModalCart');
  const form = $('#nyOrderForm');
  const modalState = $('#nyModalState');
  const formErr = $('#nyFormErr');
  const submitBtn = $('#nySubmitBtn');
  const submitText = $('#nySubmitText');
  const startedAt = $('#nyStartedAt');
  const websiteHp = $('#nyWebsite');
  const nyName = $('#nyName');
  const nyPhone = $('#nyPhone');
  const nyComment = $('#nyComment');
  const nyConsent = $('#nyConsent');
  const nyConsentWrap = $('#nyConsentWrap');
  const nyDateWrap = $('#nyDateWrap');
  const nyDateQuick = $('#nyDateQuick');
  const nyDeliveryDate = $('#nyDeliveryDate');
  let lastFocus = null;

  function getSurgutDateIso(addDays) {
    const shifted = new Date(Date.now() + 5 * 3600 * 1000 + (addDays || 0) * 86400000);
    const y = shifted.getUTCFullYear();
    const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const d = String(shifted.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatRuDate(iso) {
    const parts = String(iso || '').split('-');
    if (parts.length !== 3) return String(iso || '');
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }

  function formatDayMonthRu(iso) {
    const parts = String(iso || '').split('-');
    if (parts.length !== 3) return String(iso || '');
    const day = Number(parts[2]);
    const month = MONTHS_RU[Number(parts[1]) - 1] || parts[1];
    return `${day} ${month}`;
  }

  function syncQuickDateChips() {
    if (!nyDateQuick || !nyDeliveryDate) return;
    const val = nyDeliveryDate.value;
    $$('[data-quick-date]', nyDateQuick).forEach(btn => {
      btn.classList.toggle('is-on', btn.dataset.quickDate === val);
    });
  }

  function initDeliveryDates() {
    if (!nyDeliveryDate || !nyDateQuick) return;
    const minIso = getSurgutDateIso(MIN_ORDER_LEAD_DAYS);
    const maxIso = MAX_DELIVERY_DATE;
    nyDeliveryDate.min = minIso;
    nyDeliveryDate.max = maxIso;

    const chips = [];
    ['2026-12-30', '2026-12-31'].forEach(iso => {
      if (iso >= minIso && iso <= maxIso) {
        chips.push({ iso, label: formatDayMonthRu(iso) });
      }
    });
    if (minIso <= maxIso && !chips.some(c => c.iso === minIso)) {
      chips.push({ iso: minIso, label: `Ближайшая (${formatDayMonthRu(minIso)})` });
    }

    nyDateQuick.innerHTML = chips.map(c =>
      `<button class="ny-date-chip" type="button" data-quick-date="${c.iso}">${escapeHtml(c.label)}</button>`
    ).join('');

    const current = nyDeliveryDate.value;
    if (!current || current < minIso || current > maxIso) {
      if ('2026-12-30' >= minIso && '2026-12-30' <= maxIso) {
        nyDeliveryDate.value = '2026-12-30';
      } else {
        nyDeliveryDate.value = minIso <= maxIso ? minIso : maxIso;
      }
    }
    syncQuickDateChips();
  }

  if (nyDateQuick && nyDeliveryDate) {
    nyDateQuick.addEventListener('click', e => {
      const btn = e.target.closest('[data-quick-date]');
      if (!btn) return;
      nyDeliveryDate.value = btn.dataset.quickDate;
      syncQuickDateChips();
      if (nyDateWrap) nyDateWrap.classList.remove('is-err');
    });
    nyDeliveryDate.addEventListener('change', () => {
      syncQuickDateChips();
      if (nyDateWrap) nyDateWrap.classList.remove('is-err');
    });
  }

  function renderModalCart() {
    const items = cartItems();
    const totals = cartTotals();
    if (!items.length) {
      modalCart.innerHTML = '<p>Корзина пуста. Выберите блюда на странице.</p>';
      submitBtn.disabled = true;
      return;
    }
    submitBtn.disabled = false;
    modalCart.innerHTML = `
      <div class="ny-modal__list">
        ${items.map(({ dish, grams }) => {
          const id = escapeHtml(dish.id);
          const itemSum = dishSum(dish, grams);
          return `
            <div class="ny-modal__row">
              <div>
                <div class="ny-modal__row-title">${escapeHtml(dish.name)}</div>
                <div class="ny-modal__row-price">${formatWeight(grams)} &times; ${money(dish.price100)}/100 г = ${money(itemSum)}</div>
              </div>
              <div class="ny-stepper">
                <button class="ny-step-btn" type="button" data-step-dec="${id}" aria-label="Уменьшить на 100 г">&minus;</button>
                <span class="ny-step-qty">${formatWeight(grams)}</span>
                <button class="ny-step-btn" type="button" data-step-inc="${id}" aria-label="Увеличить на 100 г">+</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="ny-modal__summary">
        <span>Итого (${totals.positions} ${plural(totals.positions, 'блюдо', 'блюда', 'блюд')}, ${formatWeight(totals.weight)})</span>
        <strong>${money(totals.sum)}</strong>
      </div>
      <div class="ny-modal__prepay">
        <span>Предоплата 50% (доплата по факту приготовления)</span>
        <b>${money(totals.prepayment)}</b>
      </div>
      <p class="ny-modal__disclaimer">Итоговая сумма рассчитывается по факту приготовления и веса блюд.</p>
    `;
  }

  modalCart.addEventListener('click', handleWeightClick);

  function openModal() {
    if (!cartItems().length) {
      nyGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    lastFocus = document.activeElement;
    formErr.hidden = true;
    formErr.textContent = '';
    $$('.is-err', form).forEach(el => el.classList.remove('is-err'));
    form.hidden = false;
    if (modalTitle) modalTitle.hidden = false;
    if (modalSub) modalSub.hidden = false;
    modalCart.hidden = false;
    modalState.hidden = true;
    modalState.innerHTML = '';
    websiteHp.value = '';
    startedAt.value = String(Date.now());
    if (nyCitySelect) nyCitySelect.value = 'Сургут';
    syncCityWarn(state.city);
    initDeliveryDates();
    renderModalCart();
    modal.hidden = false;
    document.body.classList.add('is-modal-open');
    if (modalDialog) modalDialog.scrollTop = 0;
    setTimeout(() => nyName.focus({ preventScroll: true }), 30);
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('is-modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  nyCartOpenModal.addEventListener('click', openModal);
  if (nyHeaderCartBtn) nyHeaderCartBtn.addEventListener('click', openModal);
  if (nyMobileBarBtn) nyMobileBarBtn.addEventListener('click', openModal);

  modal.addEventListener('click', e => {
    if (e.target.closest('[data-modal-close]')) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  function formatPhoneMask(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits[0] === '8') digits = '7' + digits.slice(1);
    else if (digits[0] === '9') digits = '7' + digits;
    else if (digits[0] !== '7') digits = '7' + digits;
    digits = digits.slice(0, 11);
    let res = '+7';
    if (digits.length > 1) res += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) res += ')';
    if (digits.length > 4) res += ' ' + digits.slice(4, 7);
    if (digits.length > 7) res += '-' + digits.slice(7, 9);
    if (digits.length > 9) res += '-' + digits.slice(9, 11);
    return res;
  }

  function phoneDigits(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 10 && digits[0] === '9') digits = '7' + digits;
    if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
    return digits;
  }

  nyPhone.addEventListener('input', () => {
    nyPhone.value = formatPhoneMask(nyPhone.value);
  });

  function isProductionHost() {
    const host = location.hostname.toLowerCase();
    return host === 'vibiraiedu.ru' || host === 'www.vibiraiedu.ru';
  }

  function buildOrderSummaryText(deliveryDateIso, userComment) {
    const items = cartItems();
    const totals = cartTotals();
    const lines = [
      `Новогоднее меню, дата: ${formatRuDate(deliveryDateIso)}`,
      ...items.map(({ dish, grams }, idx) => `${idx + 1}. ${dish.name} (${formatWeight(grams)}) - ${money(dishSum(dish, grams))}`),
      `Итого (${formatWeight(totals.weight)}): ${money(totals.sum)}`,
      `Предоплата 50%: ${money(totals.prepayment)}`
    ];
    if (userComment) lines.push(`Комментарий: ${userComment}`);
    lines.push('Итоговая сумма рассчитывается по факту приготовления и веса блюд.');
    return lines.join('\n');
  }

  function collectUtm() {
    const params = new URLSearchParams(location.search);
    const utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid', 'gclid'].forEach(key => {
      const val = params.get(key);
      if (val) utm[key] = val;
    });
    utm.source_url = location.href;
    return utm;
  }

  function fireProductionTracking(payload) {
    if (!isProductionHost()) return;
    try {
      if (typeof window.ym === 'function') window.ym(92464363, 'reachGoal', 'O-Svyaz');
    } catch (_) {}
    try {
      const ct = new URLSearchParams();
      ct.set('fio', payload.name);
      ct.set('phoneNumber', payload.phone);
      ct.set('comment', payload.comment);
      ct.set('subject', 'Предзаказ новогоднего меню');
      ct.set('requestUrl', location.href);
      let ctSessionId = window.call_value ? String(window.call_value) : '';
      if (!ctSessionId && typeof window.ct === 'function') {
        try {
          const ctInfo = window.ct('calltracking_params', 'uct7jyrx');
          if (ctInfo && ctInfo.sessionId) ctSessionId = String(ctInfo.sessionId);
        } catch (_) {}
      }
      if (ctSessionId) ct.set('sessionId', ctSessionId);
      fetch('https://api.calltouch.ru/calls-service/RestAPI/requests/54497/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: ct.toString(),
        mode: 'no-cors',
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  function showPreviewFallback(summaryText) {
    form.hidden = true;
    modalCart.hidden = true;
    if (modalTitle) modalTitle.hidden = true;
    if (modalSub) modalSub.hidden = true;
    modalState.hidden = false;
    modalState.innerHTML = `
      <div class="modal__state-box modal__state-box--preview">
        <h3>Демонстрационное превью</h3>
        <p>Серверный обработчик заявок работает на основном хостинге Beget (vibiraiedu.ru). На статическом превью Vercel заказы не отправляются.</p>
        <p class="modal__state-meta">${escapeHtml(summaryText)}</p>
        <button class="btn btn--ghost ny-copy-btn" type="button" id="nyCopyListBtn">Скопировать список блюд</button>
        <div class="modal__state-channels" style="margin-top:12px">
          <a class="msg-btn msg-btn--light msg-btn--tg" target="_blank" rel="noopener" href="https://t.me/tvoivibor86"><img src="/assets/icons/social-tg.svg" alt="" width="28" height="28" aria-hidden="true"><span>Telegram</span></a>
          <a class="msg-btn msg-btn--light msg-btn--wa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=79026909192"><img src="/assets/icons/social-wa.svg" alt="" width="28" height="28" aria-hidden="true"><span>WhatsApp</span></a>
          <a class="msg-btn msg-btn--light msg-btn--max" target="_blank" rel="noopener" href="https://max.ru/u/f9LHodD0cOKBiwwO8ZmB5mFTm1brSR5f_rtA6RkVhMMDr-h_zGhriRjhoVQ"><img src="/assets/icons/social-max.svg" alt="" width="28" height="28" aria-hidden="true"><span>MAX</span></a>
          <a class="call-btn call-btn--light" href="tel:+79026909192"><span class="call-btn__ico" aria-hidden="true"><img src="/assets/icons/ic-phone.svg" alt="" width="15" height="15"></span><strong class="call-btn__num">8 (902) 690-91-92</strong></a>
        </div>
      </div>
      <button class="btn btn--ghost modal__submit" type="button" data-modal-close>Закрыть</button>
    `;
    const copyBtn = $('#nyCopyListBtn');
    if (copyBtn && navigator.clipboard) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(summaryText).then(() => {
          copyBtn.textContent = 'Список скопирован';
        }).catch(() => {});
      });
    }
    if (modalDialog) modalDialog.scrollTop = 0;
  }

  function showSuccess(data, summaryText, orderSnapshot) {
    form.hidden = true;
    modalCart.hidden = true;
    if (modalTitle) modalTitle.hidden = true;
    if (modalSub) modalSub.hidden = true;
    modalState.hidden = false;
    state.cart = {};
    saveCart();
    renderGrid();
    renderCart();
    modalCart.innerHTML = '';

    const receiptHtml = orderSnapshot ? `
      <div class="modal__state-card ny-receipt">
        <div class="ny-receipt__head">
          <strong>Новогоднее меню</strong>
          <span>Дата: ${escapeHtml(orderSnapshot.deliveryDate)}</span>
        </div>
        <ol class="ny-receipt__list">
          ${orderSnapshot.items.map((item, idx) => `
            <li class="ny-receipt__row">
              <span class="ny-receipt__item">${idx + 1}. ${escapeHtml(item.name)} (${escapeHtml(item.weight)})</span>
              <b class="ny-receipt__price">${escapeHtml(item.sum)}</b>
            </li>
          `).join('')}
        </ol>
        <div class="ny-receipt__totals">
          <div class="ny-receipt__tot-row">
            <span>Итого (${escapeHtml(orderSnapshot.totalWeight)})</span>
            <strong>${escapeHtml(orderSnapshot.totalSum)}</strong>
          </div>
          <div class="ny-receipt__tot-row">
            <span>Предоплата 50%</span>
            <strong class="ny-receipt__prepay">${escapeHtml(orderSnapshot.prepayment)}</strong>
          </div>
        </div>
        ${orderSnapshot.userComment ? `<p class="ny-receipt__comment">Комментарий: ${escapeHtml(orderSnapshot.userComment)}</p>` : ''}
        ${data.orderId ? `<div class="modal__state-id">Номер заявки: ${escapeHtml(data.orderId)}</div>` : ''}
        <p class="ny-receipt__disclaimer">Итоговая сумма рассчитывается по факту приготовления и веса блюд.</p>
      </div>
    ` : `
      <div class="modal__state-card">
        <div style="white-space:pre-line">${escapeHtml(summaryText)}</div>
        ${data.orderId ? `<div class="modal__state-id">Номер заявки: ${escapeHtml(data.orderId)}</div>` : ''}
      </div>
    `;

    modalState.innerHTML = `
      <div class="modal__state-box modal__state-box--ok" role="status" aria-live="polite">
        <div class="modal__state-ico" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h3>Предзаказ отправлен!</h3>
        <p>Менеджер получил ваш предзаказ и свяжется с вами в рабочее время с 9:00 до 23:00. Корзина очищена.</p>
        ${receiptHtml}
      </div>
      <button class="btn btn--primary modal__submit" type="button" data-modal-close>Готово</button>
    `;
    if (modalDialog) modalDialog.scrollTop = 0;
    const doneBtn = $('[data-modal-close]', modalState);
    if (doneBtn) setTimeout(() => doneBtn.focus({ preventScroll: true }), 20);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    formErr.hidden = true;
    formErr.textContent = '';
    $$('.is-err', form).forEach(el => el.classList.remove('is-err'));

    if (!cartItems().length) {
      formErr.textContent = 'Выберите хотя бы одно блюдо.';
      formErr.hidden = false;
      return;
    }

    const nameVal = nyName.value.trim();
    const phoneVal = nyPhone.value.trim();
    const dateVal = nyDeliveryDate ? nyDeliveryDate.value.trim() : '';
    const minIso = getSurgutDateIso(MIN_ORDER_LEAD_DAYS);
    const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(dateVal) && dateVal >= minIso && dateVal <= MAX_DELIVERY_DATE;

    const bad = [];
    if (nameVal.length < 2) bad.push(nyName.closest('.mfield'));
    if (phoneDigits(phoneVal).length !== 11 || phoneDigits(phoneVal)[0] !== '7') bad.push(nyPhone.closest('.mfield'));
    if (!dateValid) bad.push(nyDateWrap);
    if (!nyConsent.checked) bad.push(nyConsentWrap);

    if (bad.length) {
      bad.forEach(el => el && el.classList.add('is-err'));
      if (!dateValid && bad.length === 1) {
        formErr.textContent = `Выберите дату доставки не раньше ${formatRuDate(minIso)} и не позже 15.01.2027.`;
      } else {
        formErr.textContent = 'Проверьте имя, телефон, дату доставки (минимум за 2 дня, до 15.01.2027) и согласие с политикой.';
      }
      formErr.hidden = false;
      const firstInput = $('input', bad[0]);
      if (firstInput) firstInput.focus();
      return;
    }

    const contactRadio = $('input[name="contact_method"]:checked', form);
    const itemsNow = cartItems();
    const totalsNow = cartTotals();
    const orderSnapshot = {
      deliveryDate: formatRuDate(dateVal),
      items: itemsNow.map(({ dish, grams }) => ({
        name: dish.name,
        weight: formatWeight(grams),
        sum: money(dishSum(dish, grams))
      })),
      totalWeight: formatWeight(totalsNow.weight),
      totalSum: money(totalsNow.sum),
      prepayment: money(totalsNow.prepayment),
      userComment: nyComment.value.trim()
    };
    const summaryText = buildOrderSummaryText(dateVal, nyComment.value.trim());

    const payload = Object.assign({
      type: 'callback',
      request_type: '',
      city: 'Сургут',
      name: nameVal,
      phone: formatPhoneMask(phoneVal),
      contact_method: contactRadio ? contactRadio.value : 'Звонок',
      address: '',
      promocode: '',
      comment: summaryText,
      kcal: 0,
      days: 0,
      consent: true,
      website: websiteHp.value,
      form_started_at: Number(startedAt.value) || 0,
      form_elapsed_ms: Math.max(0, Date.now() - (Number(startedAt.value) || Date.now()))
    }, collectUtm());

    const prevText = submitText.textContent;
    submitBtn.disabled = true;
    submitText.textContent = 'Отправляем...';

    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), 15000);

    try {
      const resp = await fetch('/api/order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timerId);

      if ((resp.status === 404 || resp.status === 405) && !isProductionHost()) {
        showPreviewFallback(summaryText);
        return;
      }

      let data = null;
      try { data = await resp.json(); } catch (_) {}

      if (resp.ok && data && data.ok) {
        fireProductionTracking(payload);
        showSuccess(data, summaryText, orderSnapshot);
        form.reset();
        initDeliveryDates();
        return;
      }

      formErr.textContent = (data && data.error)
        ? data.error
        : 'Не удалось отправить предзаказ. Попробуйте ещё раз или позвоните 8 (902) 690-91-92.';
      formErr.hidden = false;
    } catch (err) {
      clearTimeout(timerId);
      formErr.textContent = (err && err.name === 'AbortError')
        ? 'Сервер отвечает слишком долго. Попробуйте ещё раз или напишите в Telegram / WhatsApp / MAX.'
        : 'Ошибка сети при отправке. Попробуйте ещё раз или позвоните 8 (902) 690-91-92.';
      formErr.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitText.textContent = prevText;
    }
  });

  /* =======================================================
     COOKIE-УВЕДОМЛЕНИЕ И АНАЛИТИКА НА БОЕВОМ ДОМЕНЕ
     ======================================================= */
  const cookieBanner = $('#cookieBanner');
  const cookieAccept = $('#cookieAccept');
  if (cookieBanner && cookieAccept) {
    let accepted = false;
    try { accepted = localStorage.getItem('tv_cookie_ok') === '1'; } catch (_) {}
    if (!accepted) cookieBanner.hidden = false;
    cookieAccept.addEventListener('click', () => {
      cookieBanner.hidden = true;
      try { localStorage.setItem('tv_cookie_ok', '1'); } catch (_) {}
    });
  }

  if (isProductionHost()) {
    const loadScript = src => {
      const s = document.createElement('script');
      s.async = true;
      s.src = src;
      document.head.appendChild(s);
    };
    const startDeferred = () => {
      setTimeout(() => {
        window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
        window.ym.l = 1 * new Date();
        loadScript('https://mc.yandex.ru/metrika/tag.js');
        window.ym(92464363, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
        loadScript('https://af.click.ru/af.js?id=13206');
      }, 1000);
      setTimeout(() => {
        window.CalltouchDataObject = 'ct';
        window.ct = window.ct || function () { (window.ct.callbacks = window.ct.callbacks || []).push(arguments); };
        window.ct.loaded = false;
        window.ct.counters = ['uct7jyrx'];
        loadScript('https://mod.calltouch.ru/' + (typeof Array.prototype.find === 'function' ? 'init-min.js' : 'init.js') + '?id=uct7jyrx');
      }, 1500);
    };
    if (document.readyState === 'complete') startDeferred();
    else window.addEventListener('load', startDeferred, { once: true });
  }

  /* =======================================================
     ВИДЕООБЗОР: КНОПКА PLAY И ПЕРЕМОТКА ПО ТАЙМКОДАМ
     ======================================================= */
  const nyVideoPlayer = $('#nyVideoPlayer');
  const nyVideoFrame = $('#nyVideoFrame');
  const nyVideoPlay = $('#nyVideoPlay');
  const seekButtons = $$('[data-seek]');

  const setActiveSeek = sec => {
    let activeBtn = null;
    seekButtons.forEach(btn => {
      const start = Number(btn.dataset.seek);
      if (sec >= start && (!activeBtn || start > Number(activeBtn.dataset.seek))) {
        activeBtn = btn;
      }
    });
    seekButtons.forEach(btn => {
      btn.classList.toggle('is-active', btn === activeBtn);
      btn.setAttribute('aria-pressed', String(btn === activeBtn));
    });
  };

  if (nyVideoPlayer && nyVideoPlay) {
    nyVideoPlay.addEventListener('click', () => {
      const promise = nyVideoPlayer.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    });
    nyVideoPlayer.addEventListener('play', () => {
      nyVideoPlay.hidden = true;
    });
    nyVideoPlayer.addEventListener('ended', () => {
      nyVideoPlay.hidden = false;
      seekButtons.forEach(btn => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      });
    });
    nyVideoPlayer.addEventListener('timeupdate', () => {
      setActiveSeek(nyVideoPlayer.currentTime);
    });
  }

  seekButtons.forEach(btn => {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      if (!nyVideoPlayer) return;
      const targetSec = Number(btn.dataset.seek);
      if (!Number.isFinite(targetSec)) return;

      seekButtons.forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });

      const jumpAndPlay = () => {
        try {
          nyVideoPlayer.currentTime = targetSec;
        } catch (_) {}
        const p = nyVideoPlayer.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (Math.abs(nyVideoPlayer.currentTime - targetSec) > 1.5) {
              try { nyVideoPlayer.currentTime = targetSec; } catch (_) {}
            }
          }).catch(() => {});
        }
      };

      if (nyVideoPlayer.readyState >= 1) {
        jumpAndPlay();
      } else {
        nyVideoPlayer.addEventListener('loadedmetadata', jumpAndPlay, { once: true });
        nyVideoPlayer.load();
      }

      if (nyVideoFrame && window.innerWidth <= 900) {
        nyVideoFrame.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  const requestedCity = new URLSearchParams(location.search).get('city');
  selectCity(INSTAGRAM_BY_CITY[requestedCity] ? requestedCity : 'Сургут');
  initDeliveryDates();
  renderGrid();
  renderCart();
})();
