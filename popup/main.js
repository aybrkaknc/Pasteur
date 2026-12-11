// popup/main.js - start-up (loaded last)

// Shows an element's scrollbar only while it scrolls
const scrollTimers = new WeakMap();
document.addEventListener('scroll', (e) => {
  const el = e.target === document ? document.documentElement : e.target;
  el.classList.add('scrolling');
  clearTimeout(scrollTimers.get(el));
  scrollTimers.set(el, setTimeout(() => el.classList.remove('scrolling'), 800));
}, true);

Promise.all([loadSettings(), activeTab]).then(([s, tabs]) => {
  initForm(s);
  initHighlightsCard();
  initUnlockCard();
  initTranslateCard(s);
  initSiteToggle(s, tabs);
  initHome(s);
});
