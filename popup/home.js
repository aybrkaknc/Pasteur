// popup/home.js - home screen: search, pinned tiles, grouped feature list, and the detail pages

const MAX_PINNED = 6;
const HOME_ICONS = {
  star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  chevron: 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z'
};

function svgIcon(d) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  return svg;
}

function initHome(s) {
  const $ = (id) => document.getElementById(id);
  const t = (key) => api.i18n.getMessage(key);
  const homeEl = $('home'), detailEl = $('detail'), backEl = $('back');
  const searchEl = $('featSearch'), pinnedWrapEl = $('pinnedWrap'), pinnedEl = $('pinned');
  const listEl = $('featList'), emptyEl = $('featEmpty');

  let pinned = s.pinned.filter((id) => FEATURES.some((f) => f.id === id)).slice(0, MAX_PINNED);
  const collapsed = new Set(s.collapsedGroups);
  let query = '';
  let focusPin = null; // Pin button to refocus after a re-render
  let selfChange = false; // A switch on this screen is writing to the real checkbox

  searchEl.placeholder = t('searchPlaceholder');
  searchEl.setAttribute('aria-label', t('searchPlaceholder'));

  const isOn = (f) => !f.toggle || $(f.toggle).checked;

  function flashStatus(key) {
    statusEl.textContent = t(key);
    clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => { statusEl.textContent = ''; }, 1500);
  }

  function togglePin(id) {
    if (pinned.includes(id)) {
      pinned = pinned.filter((p) => p !== id);
    } else if (pinned.length >= MAX_PINNED) {
      flashStatus('pinFull');
      return;
    } else {
      pinned = [...pinned, id];
    }
    focusPin = id;
    api.storage.sync.set({ pinned });
    render();
  }

  // Folds or unfolds in place so the height can animate (no re-render)
  function toggleGroup(id, head, wrap) {
    if (!collapsed.delete(id)) collapsed.add(id);
    const closed = collapsed.has(id);
    api.storage.sync.set({ collapsedGroups: [...collapsed] });
    head.setAttribute('aria-expanded', String(!closed));
    wrap.classList.toggle('closed', closed);
    wrap.inert = closed;
  }

  // Restarts the slide animation on a screen that is being shown
  function slideIn(el, cls) {
    el.classList.remove('slide-left', 'slide-right');
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function openPage(f) {
    homeEl.hidden = true;
    detailEl.hidden = false;
    slideIn(detailEl, 'slide-right');
    $('detailTitle').textContent = t(f.title);
    detailEl.querySelectorAll('.page').forEach((p) => { p.hidden = p.dataset.page !== f.id; });
    window.scrollTo(0, 0);
    backEl.focus();
  }

  function showHome() {
    detailEl.hidden = true;
    homeEl.hidden = false;
    slideIn(homeEl, 'slide-left');
  }

  function tile(f) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile' + (isOn(f) ? '' : ' off');
    const label = document.createElement('span');
    label.textContent = t(f.title);
    b.append(svgIcon(f.icon), label);
    b.addEventListener('click', () => openPage(f));
    return b;
  }

  function featureRow(f) {
    const row = document.createElement('div');
    row.className = 'feat';

    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'feat-main';
    const text = document.createElement('span');
    const title = document.createElement('span');
    title.className = 'label';
    title.textContent = t(f.title);
    const desc = document.createElement('span');
    desc.className = 'sub';
    desc.textContent = t(f.desc);
    text.append(title, desc);
    main.append(svgIcon(f.icon), text);

    const isPinned = pinned.includes(f.id);
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'pin' + (isPinned ? ' on' : '');
    pin.dataset.pin = f.id;
    pin.title = t(isPinned ? 'unpinAction' : 'pinAction');
    pin.setAttribute('aria-label', pin.title);
    pin.setAttribute('aria-pressed', String(isPinned));
    pin.appendChild(svgIcon(HOME_ICONS.star));
    pin.addEventListener('click', () => togglePin(f.id));

    // The whole row opens the page, except the pin and the switch
    row.addEventListener('click', (e) => {
      if (!e.target.closest('.pin, .switch')) openPage(f);
    });

    row.append(main, pin);
    if (f.toggle) {
      const sw = document.createElement('input');
      sw.type = 'checkbox';
      sw.className = 'switch';
      sw.checked = isOn(f);
      sw.setAttribute('aria-label', t(f.title));
      // The settings page owns the saving: change the real checkbox and let form.js store it
      sw.addEventListener('change', () => {
        const real = $(f.toggle);
        real.checked = sw.checked;
        selfChange = true;
        real.dispatchEvent(new Event('change'));
        selfChange = false;
        renderTiles();
      });
      row.appendChild(sw);
    } else {
      const go = svgIcon(HOME_ICONS.chevron);
      go.classList.add('go');
      row.appendChild(go);
    }
    return row;
  }

  function renderTiles() {
    const items = FEATURES.filter((f) => pinned.includes(f.id)).sort((a, b) => pinned.indexOf(a.id) - pinned.indexOf(b.id));
    pinnedEl.replaceChildren(...items.map(tile));
    pinnedWrapEl.hidden = query !== '' || items.length === 0;
  }

  function render() {
    renderTiles();
    const q = query.trim().toLowerCase();
    const cards = [];
    if (q) {
      const hits = FEATURES.filter((f) => (t(f.title) + ' ' + t(f.desc)).toLowerCase().includes(q));
      emptyEl.hidden = hits.length > 0;
      if (hits.length) {
        const card = document.createElement('div');
        card.className = 'card list-card';
        card.append(...hits.map(featureRow));
        cards.push(card);
      }
    } else {
      emptyEl.hidden = true;
      for (const g of FEATURE_GROUPS) {
        const items = FEATURES.filter((f) => f.group === g.id);
        if (!items.length) continue;
        const open = !collapsed.has(g.id);
        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'group-head';
        head.setAttribute('aria-expanded', String(open));
        const name = document.createElement('span');
        name.textContent = t(g.title);
        head.append(svgIcon(HOME_ICONS.chevron), name);
        const wrap = document.createElement('div');
        wrap.className = 'collapse' + (open ? '' : ' closed');
        wrap.inert = !open;
        const inner = document.createElement('div');
        inner.className = 'collapse-inner';
        const card = document.createElement('div');
        card.className = 'card list-card';
        card.append(...items.map(featureRow));
        inner.appendChild(card);
        wrap.appendChild(inner);
        head.addEventListener('click', () => toggleGroup(g.id, head, wrap));
        cards.push(head, wrap);
      }
    }
    listEl.replaceChildren(...cards);
    if (focusPin) {
      const el = listEl.querySelector(`[data-pin="${focusPin}"]`);
      if (el) el.focus();
      focusPin = null;
    }
  }

  searchEl.addEventListener('input', () => { query = searchEl.value; render(); });
  backEl.addEventListener('click', showHome);

  // The unlock warning card and the settings page change checkboxes behind the list's back
  FEATURES.filter((f) => f.toggle).forEach((f) => {
    $(f.toggle).addEventListener('change', () => { if (!selfChange) render(); });
  });

  render();
}
