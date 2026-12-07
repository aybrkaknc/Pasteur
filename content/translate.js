// content/translate.js - translation card opened by the bubble's translate button.
// The request runs in background.js; DeepL detects the source language.

let translateCard = null;

const TRANSLATE_ERRORS = {
  noKey: 'trNoKey', invalidKey: 'trErrInvalidKey', quota: 'trErrQuota',
  tooMany: 'trErrTooMany', network: 'trErrNetwork'
};

function languageName(code) {
  try {
    return new Intl.DisplayNames([api.i18n.getUILanguage()], { type: 'language' }).of(code);
  } catch (e) {
    return code;
  }
}

const TRANSLATE_WIDTH = 320;
const TRANSLATE_MIN_WIDTH = 200;
const TRANSLATE_GAP = 10; // Between the card and the text it touches; the diamond fills it

let translateLines = [];  // Boxes of the translated text, one per line
let translateMarks = null; // Frames around the text and the dashed line (the line runs under the bubble)
let translateDiamond = null;

// One box per text line: client rects overlap for nested elements
function mergeLineRects(rects) {
  const lines = [];
  for (const r of rects) {
    if (r.width < 1 || r.height < 1) continue;
    const middle = r.top + r.height / 2;
    const line = lines.find((l) => middle > l.top && middle < l.bottom);
    if (!line) {
      lines.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      continue;
    }
    line.left = Math.min(line.left, r.left);
    line.top = Math.min(line.top, r.top);
    line.right = Math.max(line.right, r.right);
    line.bottom = Math.max(line.bottom, r.bottom);
  }
  return lines.sort((a, b) => a.top - b.top);
}

function translatedTextRects() {
  const hit = hitHighlightId && hlEntries.get(hitHighlightId);
  if (hit) return mergeLineRects(hit.range.getClientRects());
  const el = document.activeElement;
  const inField = el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT');
  const sel = window.getSelection();
  if (!inField && sel && sel.rangeCount) return mergeLineRects(sel.getRangeAt(0).getClientRects());
  const rect = getSelectedText().rect;
  return rect ? mergeLineRects([rect]) : [];
}

const TRANSLATE_MAX_WORDS = 600;

// Words of the translated text with their boxes, to redraw them slightly enlarged.
// Empty for text fields and very long selections: those only get the frame.
function translatedWords() {
  const hit = hitHighlightId && hlEntries.get(hitHighlightId);
  const el = document.activeElement;
  const sel = window.getSelection();
  if (!hit && el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) return [];
  const range = hit ? hit.range : sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  if (!range) return [];

  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const words = [];
  const part = document.createRange();
  for (let node = root.nodeType === Node.TEXT_NODE ? root : walker.nextNode(); node; node = walker.nextNode()) {
    if (!range.intersectsNode(node)) continue;
    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.length;
    const style = getComputedStyle(node.parentElement);
    if (style.visibility === 'hidden') continue;
    for (const match of node.data.slice(start, end).matchAll(/\S+/g)) {
      part.setStart(node, start + match.index);
      part.setEnd(node, start + match.index + match[0].length);
      const rect = part.getClientRects()[0];
      if (!rect || rect.width < 1) continue;
      if (words.length >= TRANSLATE_MAX_WORDS) return [];
      words.push({ text: match[0], rect, style, element: node.parentElement });
    }
  }
  return words;
}

// The first opaque background behind the text, so the enlarged copy hides the original
function backgroundBehind(element) {
  for (let el = element; el; el = el.parentElement) {
    const color = getComputedStyle(el).backgroundColor;
    if (color !== 'transparent' && !/^rgba\(.*, 0\)$/.test(color)) return color;
  }
  return '#ffffff';
}

const TRANSLATE_PAD_X = 9; // Room between the text and its blue frame
const TRANSLATE_PAD_Y = 5;
const TRANSLATE_BORDER = 2;

// Long selections grow less, so they stay on screen
function liftScale(box) {
  return Math.max(1.05, Math.min(1.15, 1 + 48 / (box.right - box.left)));
}

// Area the framed and enlarged text takes, so the card does not cover it
function liftedBox(box) {
  const grow = (liftScale(box) - 1) / 2;
  const x = TRANSLATE_PAD_X + TRANSLATE_BORDER + (box.right - box.left) * grow;
  const y = TRANSLATE_PAD_Y + TRANSLATE_BORDER + (box.bottom - box.top) * grow;
  return { left: box.left - x, top: box.top - y, right: box.right + x, bottom: box.bottom + y };
}

function placeBox(el, box, origin, padX, padY) {
  Object.assign(el.style, {
    left: `${box.left - origin.left - padX}px`, top: `${box.top - origin.top - padY}px`,
    width: `${box.right - box.left + 2 * padX}px`, height: `${box.bottom - box.top + 2 * padY}px`
  });
}

// A copy of the translated lines, framed and enlarged as one piece. Layers: blue boxes, then
// page-colored boxes 2px smaller (together they outline the whole shape), then the words.
function makeLiftedText(lines, words) {
  const box = boundingBox(lines);
  const group = document.createElement('div');
  group.className = 'tr-group';
  Object.assign(group.style, {
    left: `${box.left}px`, top: `${box.top}px`,
    width: `${box.right - box.left}px`, height: `${box.bottom - box.top}px`
  });
  const addBoxes = (className, padX, padY, color) => {
    for (const line of lines) {
      const el = document.createElement('div');
      el.className = className;
      placeBox(el, line, box, padX, padY);
      if (color) el.style.background = color;
      group.appendChild(el);
    }
  };

  // Text fields and very long selections have no words to copy: frame only
  if (!words.length) {
    addBoxes('tr-frame', TRANSLATE_PAD_X, TRANSLATE_PAD_Y);
    return group;
  }

  group.classList.add('tr-lifted');
  group.style.setProperty('--tr-scale', liftScale(box).toFixed(3));
  addBoxes('tr-edge', TRANSLATE_PAD_X + TRANSLATE_BORDER, TRANSLATE_PAD_Y + TRANSLATE_BORDER);
  addBoxes('tr-fill', TRANSLATE_PAD_X, TRANSLATE_PAD_Y, backgroundBehind(words[0].element));
  for (const { text, rect, style } of words) {
    const word = document.createElement('span');
    word.textContent = text;
    Object.assign(word.style, {
      left: `${rect.left - box.left}px`, top: `${rect.top - box.top}px`,
      lineHeight: `${rect.height}px`,
      fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
      fontStyle: style.fontStyle, letterSpacing: style.letterSpacing,
      textTransform: style.textTransform, color: style.color
    });
    group.appendChild(word);
  }
  return group;
}

function boundingBox(lines) {
  return {
    left: Math.min(...lines.map((l) => l.left)),
    top: Math.min(...lines.map((l) => l.top)),
    right: Math.max(...lines.map((l) => l.right)),
    bottom: Math.max(...lines.map((l) => l.bottom))
  };
}

function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function clampTo(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

// Where the card goes. First a side where it touches the text (below, above, right, left);
// if the bubble is in the way, the same sides beyond the bubble. heightFor(width) measures the card.
function chooseTranslateSpot(sel, bubble, view, heightFor, anchors = {}) {
  const edge = 8;
  const fullWidth = Math.min(TRANSLATE_WIDTH, view.width - 2 * edge);
  const cx = (sel.left + sel.right) / 2;
  const cy = (sel.top + sel.bottom) / 2;

  const spot = (side, from, beyond) => {
    const vertical = side === 'below' || side === 'above';
    const gap = beyond ? 8 : TRANSLATE_GAP;
    let width = fullWidth;
    if (!vertical) {
      const room = side === 'right' ? view.width - from.right - gap - edge : from.left - gap - edge;
      if (room < TRANSLATE_MIN_WIDTH) return null;
      width = Math.min(width, room);
    }
    const height = heightFor(width);
    let left;
    let top;
    if (vertical) {
      left = clampTo((anchors[side] ?? cx) - width / 2, edge, view.width - width - edge);
      top = side === 'below' ? from.bottom + gap : from.top - gap - height;
      if (top < edge || top + height > view.height - edge) return null;
    } else {
      left = side === 'right' ? from.right + gap : from.left - gap - width;
      top = clampTo(cy - height / 2, edge, view.height - height - edge);
    }
    const card = { left, top, right: left + width, bottom: top + height };
    if (rectsOverlap(card, sel) || rectsOverlap(card, bubble)) return null;
    return { side, left, top, width, height, touching: !beyond };
  };

  const sides = ['below', 'above', 'right', 'left'];
  for (const side of sides) {
    const found = spot(side, sel, false);
    if (found) return found;
  }
  for (const side of sides) {
    const found = spot(side, bubble, true);
    if (found) return found;
  }
  // No free side (tiny window or huge selection): keep the card on screen
  const height = heightFor(fullWidth);
  const below = view.height - sel.bottom >= sel.top;
  return {
    side: below ? 'below' : 'above',
    left: clampTo(cx - fullWidth / 2, edge, view.width - fullWidth - edge),
    top: clampTo(below ? sel.bottom + 8 : sel.top - 8 - height, edge, view.height - height - edge),
    width: fullWidth,
    height,
    touching: false
  };
}

// Dashed path from a card that does not touch the text to the nearest line of the text
function translateLeaderPath(spot, lines, bubble, view) {
  const first = lines[0];
  const last = lines[lines.length - 1];
  const right = spot.left + spot.width;
  const middle = spot.top + spot.height / 2;
  if (spot.side === 'below' || spot.side === 'above') {
    // Around the bubble: out of the card's side, along it, into the end of the line
    const line = spot.side === 'below' ? last : first;
    const y = (line.top + line.bottom) / 2;
    const leftX = Math.min(spot.left, bubble.left, line.left) - 14;
    if (leftX >= 4) return `M${spot.left} ${middle} H${leftX} V${y} H${line.left}`;
    const rightX = Math.min(Math.max(right, bubble.right, line.right) + 14, view.width - 4);
    return `M${right} ${middle} H${rightX} V${y} H${line.right}`;
  }
  // From the side: below the text, then up into it
  const x = (last.left + last.right) / 2;
  const startX = spot.side === 'right' ? spot.left : right;
  const turnX = startX + (spot.side === 'right' ? -10 : 10);
  return `M${startX} ${middle} H${turnX} V${last.bottom + 8} H${x} V${last.bottom}`;
}

function removeTranslateMarks() {
  if (translateMarks) translateMarks.remove();
  if (translateDiamond) translateDiamond.remove();
  translateMarks = null;
  translateDiamond = null;
}

function drawTranslateMarks(spot, bubble, view) {
  removeTranslateMarks();
  translateMarks = document.createElement('div');
  // Dim everything but the translated lines
  const dim = document.createElement('div');
  dim.className = 'tr-dim';
  const words = translatedWords();
  const holes = (words.length ? [] : translateLines)
    .map((l) => `M${l.left - TRANSLATE_PAD_X} ${l.top - TRANSLATE_PAD_Y}H${l.right + TRANSLATE_PAD_X}V${l.bottom + TRANSLATE_PAD_Y}H${l.left - TRANSLATE_PAD_X}Z`)
    .join('');
  dim.style.clipPath = `path(evenodd, "M0 0H${window.innerWidth}V${window.innerHeight}H0Z${holes}")`;
  translateMarks.prepend(dim);

  translateMarks.appendChild(makeLiftedText(translateLines, words));

  if (spot.touching) {
    translateDiamond = document.createElement('div');
    translateDiamond.className = 'tr-diamond';
    const vertical = spot.side === 'below' || spot.side === 'above';
    const line = spot.side === 'above' ? translateLines[0] : translateLines[translateLines.length - 1];
    const sel = boundingBox(translateLines);
    const x = vertical
      ? clampTo(liftedLineCenter(line), spot.left + 16, spot.left + spot.width - 16)
      : (spot.side === 'right' ? spot.left : spot.left + spot.width);
    const y = vertical
      ? (spot.side === 'below' ? spot.top : spot.top + spot.height)
      : clampTo((sel.top + sel.bottom) / 2, spot.top + 16, spot.top + spot.height - 16);
    translateDiamond.style.left = `${x - 6}px`;
    translateDiamond.style.top = `${y - 6}px`;
    shadowRoot.appendChild(translateDiamond); // Above the card border
  } else {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'tr-leader');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', translateLeaderPath(spot, translateLines, bubble, view));
    svg.appendChild(path);
    translateMarks.appendChild(svg);
  }
  shadowRoot.appendChild(translateMarks); // Last, so the text frames stay above the bubble and card shadows
}

// Where an enlarged line's middle ends up: the card below or above the text is centered on it
function liftedLineCenter(line) {
  const box = boundingBox(translateLines);
  const middle = (box.left + box.right) / 2;
  return middle + ((line.left + line.right) / 2 - middle) * liftScale(box);
}

function placeTranslateCard() {
  const bubble = notificationElement.getBoundingClientRect();
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
  const sel = translateLines.length ? liftedBox(boundingBox(translateLines)) : bubble;
  const spot = chooseTranslateSpot(sel, bubble, view, (width) => {
    translateCard.style.width = `${width}px`;
    return translateCard.offsetHeight;
  }, translateLines.length ? {
    below: liftedLineCenter(translateLines[translateLines.length - 1]),
    above: liftedLineCenter(translateLines[0])
  } : {});
  translateCard.style.width = `${spot.width}px`;
  translateCard.style.left = `${spot.left}px`;
  translateCard.style.top = `${spot.top}px`;
  if (translateLines.length) drawTranslateMarks(spot, bubble, view);
}

function closeTranslateCard() {
  if (!translateCard) return;
  translateCard.remove();
  translateCard = null;
  removeTranslateMarks();
  notificationElement.classList.remove('translating');
  if (bubbleActive && !bubbleOffscreen) startHideTimer(settings.duration);
}

function makeCardElement(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}

function openTranslateCard(text) {
  closeSettingsPanel();
  closeTranslateCard();
  clearTimeout(hideTimeout); // The bubble stays as long as the card is open

  const card = makeCardElement('div', 'tr-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', api.i18n.getMessage('trTitle'));
  card.addEventListener('mousedown', (e) => e.preventDefault()); // Keep the page selection

  const head = makeCardElement('div', 'tr-head');
  const langs = makeCardElement('span', 'tr-langs', api.i18n.getMessage('trLoading'));
  const closeBtn = makeIconButton('tr-close', api.i18n.getMessage('trClose'), [{ d: ICONS.close }]);
  head.append(langs, closeBtn);

  const body = makeCardElement('div', 'tr-body');
  body.setAttribute('aria-live', 'polite');
  const foot = makeCardElement('div', 'tr-foot');
  card.append(head, body, foot);

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeTranslateCard();
  });

  translateCard = card;
  translateLines = translatedTextRects();
  notificationElement.classList.add('translating');
  shadowRoot.appendChild(card);
  placeTranslateCard();

  const target = settings.translateTarget;
  const showError = (code) => {
    langs.textContent = api.i18n.getMessage('trTitle');
    body.textContent = api.i18n.getMessage(TRANSLATE_ERRORS[code] || 'trErrFailed');
    body.classList.add('tr-error');
    if (code === 'noKey' || code === 'invalidKey') {
      const open = makeCardElement('button', 'tr-open', api.i18n.getMessage('trOpenSettings'));
      open.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTranslateCard();
        openSettingsPanel();
      });
      foot.appendChild(open);
    }
  };

  const request = api.runtime.sendMessage({ pasteur: 'translate', text, target });
  request.then((res) => {
    if (translateCard !== card) return; // Closed or replaced in the meantime
    if (!res || !res.ok) {
      showError(res && res.error);
    } else {
      langs.textContent = `${languageName(res.detected)} → ${languageName(target)}`;
      body.textContent = res.text;
      const label = api.i18n.getMessage('copyAction');
      const copy = makeIconButton('tr-copy', label, [{ d: ICONS.clipboard + ICONS.textLines }]);
      copy.addEventListener('click', (e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(res.text).then(() => {
          copy.querySelector('path').setAttribute('d', ICONS.check);
          copy.title = api.i18n.getMessage('copiedMessage');
        }, (err) => console.error('Copy Failed:', err));
      });
      foot.appendChild(copy);
    }
    placeTranslateCard();
  }, () => {
    if (translateCard !== card) return;
    showError('failed');
    placeTranslateCard();
  });
}
