# Pasteur design language

This document records the visual language that already exists in Pasteur. New features and settings follow it, so the extension keeps one voice as it grows. Values come from `popup.css`, `content/bubble-styles.js`, `highlight.css`, `content/icons.js` and `icons/icon.svg`. When code and this file disagree, fix the one that is wrong in the same change.

## 1. Principles

- One dark surface. Depth comes from thin lines and translucent white layers, not from extra colors.
- Accent is rare. Blue marks focus, selection and "on". Green marks success. Red and orange appear only for errors and warnings.
- The same component looks the same in the toolbar popup and in the in-page panel (an iframe, 340px wide).
- The page cannot restyle us. The bubble and cards live in a shadow root, the settings panel in an iframe.
- Dark only. There is no light theme.
- Touch is a first-class input. Targets grow under `@media (pointer: coarse)`.
- Every user-facing string is localized (`en`, `tr`, `de`, `es`, `fr`, `it`). DOM is built with `textContent`, never `innerHTML` with text.

## 2. Color

All values are literal today. Treat them as tokens: reuse them, do not invent near-duplicates.

| Role | Value | Used for |
| --- | --- | --- |
| Surface | `#1a1c1e` | popup body, bubble, panel, translation card, menus |
| Error surface | `#2c1a1a` | bubble in error state |
| Card | `rgba(255,255,255,0.04)` | `.card` |
| Field | `rgba(255,255,255,0.06)` | inputs, selects, `.btn` |
| Hover | `rgba(255,255,255,0.12)` | icon buttons, button hover, field hover |
| Switch off | `rgba(255,255,255,0.2)` | `.switch` track |
| Text | `#ffffff` | primary text, icons |
| Muted | `rgba(255,255,255,0.6)` | `.sub`, labels, language line |
| Line | `rgba(255,255,255,0.1)` | card and field borders, header rule |
| Line (floating) | `rgba(255,255,255,0.15)` | bubble, panel, menu, translation button borders |
| Divider | `rgba(255,255,255,0.2)` | `.hl-sep` inside the bubble |
| Accent | `#5fa8ff` | focus ring, switch on, blue highlight color |
| Success | `#66d17a` | check mark, status text, green highlight color |
| Error text | `#ff8a80` | errors, danger button |
| Warning | `rgba(255,176,32,0.5)` border, `rgba(255,176,32,0.08)` fill | `.card.warn` |
| Translate | `#378add` | translation card border, frames, leader line |

Highlight pen colors (UI): yellow `#ffd60a`, green `#66d17a`, pink `#ff7eb6`, blue `#5fa8ff`. Page paint uses the same hues at 0.65 to 0.75 alpha (`highlight.css`). The highlight the user just jumped to is orange `#ff8c00`.

## 3. Typography

- Family: `'Inter', -apple-system, system-ui, sans-serif`.
- Body 13px. Title 14px, weight 600, letter-spacing 0.2px. Labels weight 600.
- Supporting text (`.sub`): 11px, muted, line-height 1.4.
- Translation card: 14px, line-height 1.5. Small card buttons: 12px.
- Two weights only: regular and 600.

## 4. Space and shape

- Popup body padding 12. Card padding 10 by 12, 8 below each card. Gap between controls 12.
- Rows inside a card are separated by a 1px line with 10px above and below.
- Radius: containers (card, bubble, panel, translation card) 12. Menus 10. Buttons, fields and icon buttons 8. Text frames 6. Dots 50%.
- Bubble: height 40, padding 4, icon button 32 by 32 with an 18px icon, 2px between buttons. Color dots 16px.
- Popup and panel width: 340px, fixed.

## 5. Elevation

Three floating levels exist. Do not add a fourth.

| Level | Shadow | Used for |
| --- | --- | --- |
| Bubble | `0 2px 8px -2px rgba(0,0,0,0.35)` | the selection bubble |
| Menu | `0 8px 16px -6px rgba(0,0,0,0.3)` | pen menu and other small popovers |
| Panel | `0 12px 24px -6px rgba(0,0,0,0.3)` | in-page settings panel |

The translation card is a special case: `0 4px 10px rgba(0,0,0,0.3), 0 20px 44px rgba(0,0,0,0.48)`, plus a dimmed page behind it. The popup itself has no shadow.

## 6. Motion

- Spring curve for things that appear or toggle: `cubic-bezier(0.175, 0.885, 0.32, 1.275)`. Bubble and panel enter in 0.25 to 0.3s, the switch knob in 0.25s.
- Hover and color changes: 0.2s ease.
- The panel slides in from the side of the bubble it opens on (8px offset, scale 0.96).
- Honor `prefers-reduced-motion`. Today only the translation lift does; new animation must respect it.

## 7. Icons

- Material-style filled shapes in a 24 by 24 viewBox, kept in the `ICONS` map in `content/icons.js`. `makeIconButton()` builds the button.
- 18px in the bubble, 22px on touch. Color is white; state may recolor (check mark green, error clipboard red, pen in its highlight color).
- No icon font and no external files. New icons are added as paths to `ICONS` (bubble) or as inline `<svg>` (popup).

## 8. Components

Popup:

- `.card`: translucent surface, 1px line, radius 12. `.card.warn` for warnings.
- `.row`: two ends, label left, control right. `.label` is bold, `.sub` below it.
- `.switch`: 34 by 20 checkbox, blue when on, spring knob. 46 by 28 on touch.
- Fields: `input[type=number|password]`, `select`, `textarea` share the field surface; focus draws a 2px accent outline.
- `.btn`: field surface, 600 weight, radius 8. `.btn.icon`: 32px square. `.btn.danger`: red text and border.
- `details` for collapsible blocks, with a rotating chevron.

Bubble:

- Dark pill with icon buttons. Separators (`.hl-sep`) group related actions.
- States by class: `success`, `error`, `offer`; `via-text` and `via-link` pick which button shows the check mark.
- Menus open above the button, below it when the bubble is near the top edge (`dots-below`).
- The panel opens toward free space around the bubble, with a caret that points at the gear.

Patterns:

- An action that deletes data takes two clicks: the first click changes the label to the confirm text and adds `.danger`.
- An action that needs a permission asks for it directly inside the click handler (user gesture), as the DeepL key flow does.
- Errors are short sentences in error red. Success is shown by an icon change, with text only for screen readers.

## 9. Bubble layouts

Horizontal (today): a pill above the selection. Used while the number of enabled actions is at or below the threshold (default 6).

Vertical (planned): above the threshold the bubble becomes a column to the right of the selected text. Rules:

- Anchor: x = selection right + 10, y = selection top - 4.
- No room on the right: flip to the left of the selection.
- More than 8 actions: two columns, so the list never runs past the viewport.
- Rows are icon only by default, 32px high (44px on touch). An option adds the action name next to the icon.
- Submenus open to the side of the list that has room.
- Clicking an action behaves exactly as in the horizontal bubble.

## 10. Checklist for new work

1. No new colors. Pick from section 2.
2. No new shadow level. Use bubble, menu or panel.
3. Reuse `.card`, `.row`, `.switch`, `.btn` and the bubble button classes before writing new ones.
4. Add every string to all six locales in the same change and keep key counts equal.
5. Check touch sizes and reduced motion.
6. Try it in the toolbar popup and in the 340px in-page panel.
7. Features that send text to a service are off by default, ask for host permission at the moment of use, and say what data goes where in the feature's settings.
