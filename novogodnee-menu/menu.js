/* =========================================================
   «Твой Выбор» — Новогоднее меню, корзина и предзаказ
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const money = n => '~' + Number(n || 0).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₽';

  const DISHES = [
    { id: 'shuba', cat: 'salads', catLabel: 'Салаты', name: 'Сельдь под шубой в рулете', weight: 500, kcal: 185, p: 9, f: 13, c: 8, price: 890 },
    { id: 'granat', cat: 'salads', catLabel: 'Салаты', name: 'Гранатовый рулет', weight: 500, kcal: 195, p: 11, f: 12, c: 11, price: 950 },
    { id: 'mimoza', cat: 'salads', catLabel: 'Салаты', name: 'Салат «Мимоза»', weight: 500, kcal: 205, p: 12, f: 14, c: 8, price: 850 },
    { id: 'krab', cat: 'salads', catLabel: 'Салаты', name: 'Крабовый салат', weight: 500, kcal: 145, p: 8, f: 8, c: 10, price: 790 },
    { id: 'obzhorka', cat: 'salads', catLabel: 'Салаты', name: 'Салат «Обжорка» с курицей', weight: 500, kcal: 210, p: 14, f: 13, c: 9, price: 890 },
    { id: 'ananas', cat: 'salads', catLabel: 'Салаты', name: 'Салат с курицей и ананасом', weight: 500, kcal: 175, p: 13, f: 9, c: 11, price: 920 },
    { id: 'yazyk', cat: 'salads', catLabel: 'Салаты', name: 'Салат с языком и огурцом', weight: 500, kcal: 165, p: 14, f: 10, c: 5, price: 1190 },
    { id: 'holodec', cat: 'cold', catLabel: 'Холодные закуски', name: 'Холодец из курицы', weight: 500, kcal: 120, p: 16, f: 5, c: 2, price: 790 },
    { id: 'zalivnoe', cat: 'cold', catLabel: 'Холодные закуски', name: 'Заливное из курицы', weight: 500, kcal: 95, p: 14, f: 3, c: 3, price: 820 },
    { id: 'kurica-kartofel', cat: 'hot', catLabel: 'Горячее', name: 'Курочка с картофелем по-домашнему', weight: 600, kcal: 155, p: 12, f: 6, c: 14, price: 950 },
    { id: 'rulet-griby', cat: 'hot', catLabel: 'Горячее', name: 'Куриный рулет с грибами и сыром', weight: 500, kcal: 190, p: 19, f: 11, c: 3, price: 1150 },
    { id: 'govyadina-chernosliv', cat: 'hot', catLabel: 'Горячее', name: 'Говядина с черносливом', weight: 500, kcal: 215, p: 17, f: 12, c: 10, price: 1390 },
    { id: 'zharkoe', cat: 'hot', catLabel: 'Горячее', name: 'Домашнее жаркое с говядиной', weight: 600, kcal: 170, p: 13, f: 8, c: 11, price: 1250 },
    { id: 'utka', cat: 'hot', catLabel: 'Горячее', name: 'Утка с яблоками и апельсином', weight: 800, kcal: 245, p: 16, f: 17, c: 7, price: 1890 },
    { id: 'utinye-okorochka', cat: 'hot', catLabel: 'Горячее', name: 'Утиные окорочка в брусничном соусе', weight: 500, kcal: 230, p: 17, f: 15, c: 6, price: 1450 }
  ];

  const DISH_MAP = Object.fromEntries(DISHES.map(d => [d.id, d]));

  const INSTAGRAM_BY_CITY = {
    'Сургут': 'https://instagram.com/tvoivibor_surgut?utm_medium=copy_link',
    'Нефтеюганск': 'https://instagram.com/tvoivibor_nefteugansk?utm_medium=copy_link'
  };

  const CART_KEY = 'tv_ny_cart_v1';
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
        const qty = Number(parsed[id]);
        if (DISH_MAP[id] && Number.isInteger(qty) && qty > 0) {
          clean[id] = Math.min(20, qty);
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

  function cartItems() {
    return DISHES
      .filter(d => (state.cart[d.id] || 0) > 0)
      .map(d => ({ dish: d, qty: state.cart[d.id] }));
  }

  function cartTotals() {
    return cartItems().reduce((acc, item) => {
      acc.qty += item.qty;
      acc.weight += item.dish.weight * item.qty;
      acc.sum += item.dish.price * item.qty;
      return acc;
    }, { qty: 0, weight: 0, sum: 0 });
  }

  function setDishQty(id, nextQty) {
    if (!DISH_MAP[id]) return;
    if (nextQty <= 0) {
      delete state.cart[id];
    } else {
      state.cart[id] = Math.min(20, nextQty);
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
  const nyCityBadge = $('#nyCityBadge');
  const nyCartCity = $('#nyCartCity');
  const nyCitySelect = $('#nyCitySelect');
  const ftrInstagram = $('#ftrInstagram');

  function toggleCity(open) {
    cityList.hidden = !open;
    cityBtn.setAttribute('aria-expanded', String(open));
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
    if (nyCityBadge) nyCityBadge.textContent = city;
    if (nyCartCity) nyCartCity.textContent = city;
    if (nyCitySelect) nyCitySelect.value = city;
    if (ftrInstagram) ftrInstagram.href = INSTAGRAM_BY_CITY[city];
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

  const requestedCity = new URLSearchParams(location.search).get('city');
  selectCity(INSTAGRAM_BY_CITY[requestedCity] ? requestedCity : 'Сургут');

  /* =======================================================
     КАТАЛОГ БЛЮД И КОРЗИНА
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
  const nyCartOpenModal = $('#nyCartOpenModal');
  const nyHeaderCartBtn = $('#nyHeaderCartBtn');
  const nyHeaderCount = $('#nyHeaderCount');
  const nyMobileBar = $('#nyMobileBar');
  const nyBarCount = $('#nyBarCount');
  const nyBarSum = $('#nyBarSum');
  const nyMobileBarBtn = $('#nyMobileBarBtn');

  function formatWeight(grams) {
    if (grams >= 1000) {
      return `~${(grams / 1000).toFixed(1).replace('.0', '').replace('.', ',')} кг`;
    }
    return `~${grams} г`;
  }

  function renderGrid() {
    const items = state.cat === 'all' ? DISHES : DISHES.filter(d => d.cat === state.cat);
    nyGrid.innerHTML = items.map((d, idx) => {
      const qty = state.cart[d.id] || 0;
      const loading = idx < 4 ? 'eager' : 'lazy';
      return `
        <article class="ny-card${qty > 0 ? ' is-in-cart' : ''}" data-id="${escapeHtml(d.id)}" data-cat="${escapeHtml(d.cat)}">
          <div class="ny-card__pic">
            <img src="/assets/new-year/${escapeHtml(d.id)}.webp" alt="${escapeHtml(d.name)}" width="600" height="600" loading="${loading}">
            ${qty > 0 ? `<span class="ny-card__badge" aria-label="В корзине: ${qty}">${qty}</span>` : ''}
          </div>
          <div class="ny-card__body">
            <span class="ny-card__cat">${escapeHtml(d.catLabel)}</span>
            <h2 class="ny-card__name">${escapeHtml(d.name)}</h2>
            <p class="ny-card__meta">~${d.weight} г &middot; ~${d.kcal} ккал/100 г<br>Б ${d.p} / Ж ${d.f} / У ${d.c}</p>
            <div class="ny-card__foot">
              <strong class="ny-card__price">${money(d.price)}</strong>
              ${qty > 0 ? `
                <div class="ny-stepper" role="group" aria-label="Количество: ${escapeHtml(d.name)}">
                  <button class="ny-step-btn" type="button" data-dec="${escapeHtml(d.id)}" aria-label="Уменьшить количество">&minus;</button>
                  <span class="ny-step-qty">${qty}</span>
                  <button class="ny-step-btn" type="button" data-inc="${escapeHtml(d.id)}" aria-label="Увеличить количество">+</button>
                </div>
              ` : `
                <button class="btn btn--primary ny-add" type="button" data-add="${escapeHtml(d.id)}">Выбрать</button>
              `}
            </div>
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
      nyHeaderCount.textContent = String(totals.qty);
    }

    if (nyMobileBar) {
      nyMobileBar.hidden = !hasItems;
      document.body.classList.toggle('has-ny-bar', hasItems);
      nyBarCount.textContent = `${totals.qty} ${plural(totals.qty, 'блюдо', 'блюда', 'блюд')}`;
      nyBarSum.textContent = `${money(totals.sum)} · ${formatWeight(totals.weight)}`;
    }

    if (!hasItems) {
      nyCartList.innerHTML = '';
      return;
    }

    nyCartList.innerHTML = items.map(({ dish, qty }) => `
      <li class="ny-cart__item">
        <div>
          <p class="ny-cart__item-name">${escapeHtml(dish.name)}</p>
          <p class="ny-cart__item-sub">${qty} × ${money(dish.price)} = <b>${money(dish.price * qty)}</b></p>
        </div>
        <div class="ny-cart__item-ctrl">
          <div class="ny-stepper">
            <button class="ny-step-btn" type="button" data-dec="${escapeHtml(dish.id)}" aria-label="Уменьшить">&minus;</button>
            <span class="ny-step-qty">${qty}</span>
            <button class="ny-step-btn" type="button" data-inc="${escapeHtml(dish.id)}" aria-label="Увеличить">+</button>
          </div>
          <button class="ny-cart__del" type="button" data-del="${escapeHtml(dish.id)}" aria-label="Удалить ${escapeHtml(dish.name)}">&times;</button>
        </div>
      </li>
    `).join('');

    nyCartCount.textContent = `${totals.qty} ${plural(totals.qty, 'блюдо', 'блюда', 'блюд')}`;
    nyCartWeight.textContent = formatWeight(totals.weight);
    nyCartSum.textContent = money(totals.sum);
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

  function handleQtyClick(e) {
    const add = e.target.closest('[data-add]');
    if (add) {
      const id = add.dataset.add;
      setDishQty(id, (state.cart[id] || 0) + 1);
      return;
    }
    const inc = e.target.closest('[data-inc]');
    if (inc) {
      const id = inc.dataset.inc;
      setDishQty(id, (state.cart[id] || 0) + 1);
      return;
    }
    const dec = e.target.closest('[data-dec]');
    if (dec) {
      const id = dec.dataset.dec;
      setDishQty(id, (state.cart[id] || 0) - 1);
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      setDishQty(del.dataset.del, 0);
    }
  }

  nyGrid.addEventListener('click', handleQtyClick);
  nyCartList.addEventListener('click', handleQtyClick);
  nyClearCart.addEventListener('click', () => {
    state.cart = {};
    saveCart();
    renderGrid();
    renderCart();
  });

  /* =======================================================
     МОДАЛЬНОЕ ОКНО ПРЕДЗАКАЗА И ОТПРАВКА НА /api/order.php
     ======================================================= */
  const modal = $('#nyOrderModal');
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
  let lastFocus = null;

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
        ${items.map(({ dish, qty }) => `
          <div class="ny-modal__row">
            <div>
              <div class="ny-modal__row-title">${escapeHtml(dish.name)}</div>
              <div class="ny-modal__row-price">${qty} × ${money(dish.price)} = ${money(dish.price * qty)}</div>
            </div>
            <div class="ny-stepper">
              <button class="ny-step-btn" type="button" data-dec="${escapeHtml(dish.id)}" aria-label="Уменьшить">&minus;</button>
              <span class="ny-step-qty">${qty}</span>
              <button class="ny-step-btn" type="button" data-inc="${escapeHtml(dish.id)}" aria-label="Увеличить">+</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="ny-modal__summary">
        <span>Итого (${totals.qty} ${plural(totals.qty, 'блюдо', 'блюда', 'блюд')}, ${formatWeight(totals.weight)})</span>
        <strong>${money(totals.sum)}</strong>
      </div>
    `;
  }

  modalCart.addEventListener('click', handleQtyClick);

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
    modalState.hidden = true;
    modalState.innerHTML = '';
    websiteHp.value = '';
    startedAt.value = String(Date.now());
    nyCitySelect.value = state.city;
    renderModalCart();
    modal.hidden = false;
    document.body.classList.add('is-modal-open');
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

  function buildOrderSummaryText(deliveryDate, userComment) {
    const items = cartItems();
    const totals = cartTotals();
    const lines = items.map(({ dish, qty }) => `${dish.name} × ${qty} (${money(dish.price * qty)})`);
    let text = `Новогоднее меню (${deliveryDate}, итого ${totals.qty} шт., ${money(totals.sum)}): ` + lines.join('; ');
    if (userComment) text += `. Комментарий: ${userComment}`;
    return text;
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
      if (window.call_value) ct.set('sessionId', String(window.call_value));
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
  }

  function showSuccess(data, summaryText) {
    form.hidden = true;
    modalState.hidden = false;
    modalState.innerHTML = `
      <div class="modal__state-box">
        <h3>Предзаказ принят!</h3>
        <p>${escapeHtml(data.message || 'Менеджер свяжется с вами в рабочее время с 9:00 до 23:00.')}</p>
        <p class="modal__state-meta">${escapeHtml(summaryText)}</p>
        ${data.orderId ? `<p class="modal__state-meta">Номер заявки: ${escapeHtml(data.orderId)}</p>` : ''}
      </div>
      <button class="btn btn--primary modal__submit" type="button" data-modal-close>Готово</button>
    `;
    state.cart = {};
    saveCart();
    renderGrid();
    renderCart();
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
    const bad = [];
    if (nameVal.length < 2) bad.push(nyName.closest('.mfield'));
    if (phoneDigits(phoneVal).length !== 11 || phoneDigits(phoneVal)[0] !== '7') bad.push(nyPhone.closest('.mfield'));
    if (!nyConsent.checked) bad.push(nyConsentWrap);

    if (bad.length) {
      bad.forEach(el => el && el.classList.add('is-err'));
      formErr.textContent = 'Проверьте имя, телефон и согласие с политикой.';
      formErr.hidden = false;
      const firstInput = $('input', bad[0]);
      if (firstInput) firstInput.focus();
      return;
    }

    const contactRadio = $('input[name="contact_method"]:checked', form);
    const dateRadio = $('input[name="delivery_date"]:checked', form);
    const deliveryDate = dateRadio ? dateRadio.value : '30 декабря';
    const summaryText = buildOrderSummaryText(deliveryDate, nyComment.value.trim());

    const payload = Object.assign({
      type: 'callback',
      request_type: '',
      city: nyCitySelect.value,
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
      form_started_at: Number(startedAt.value) || 0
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
        showSuccess(data, summaryText);
        form.reset();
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

  renderGrid();
  renderCart();
})();
