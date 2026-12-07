// popup/translate.js - translation settings: target language and the user's DeepL API key

const TRANSLATE_LANGS = [
  ['TR', 'Türkçe'], ['EN-US', 'English'], ['DE', 'Deutsch'], ['FR', 'Français'],
  ['ES', 'Español'], ['IT', 'Italiano'], ['PT-BR', 'Português'], ['NL', 'Nederlands'],
  ['PL', 'Polski'], ['RU', 'Русский'], ['UK', 'Українська'], ['AR', 'العربية'],
  ['JA', '日本語'], ['KO', '한국어'], ['ZH-HANS', '中文']
];

function deeplOrigin(key) {
  return key.endsWith(':fx') ? 'https://api-free.deepl.com/*' : 'https://api.deepl.com/*';
}

function initTranslateCard(s) {
  const $ = (id) => document.getElementById(id);
  const setupEl = $('trSetup'), savedEl = $('trSaved');
  const keyEl = $('trKey'), langEl = $('trLang'), msgEl = $('trMsg');

  for (const [code, name] of TRANSLATE_LANGS) langEl.add(new Option(name, code));
  langEl.value = TRANSLATE_LANGS.some(([c]) => c === s.translateTarget) ? s.translateTarget : 'TR';
  langEl.addEventListener('change', () => api.storage.sync.set({ translateTarget: langEl.value }));

  function showError(key) {
    msgEl.textContent = key ? api.i18n.getMessage(key) : '';
    msgEl.hidden = !key;
  }

  function showState(hasKey) {
    setupEl.hidden = hasKey;
    savedEl.hidden = !hasKey;
  }

  api.storage.local.get({ deeplKey: '' }).then(({ deeplKey }) => showState(!!deeplKey));

  // The permission request must run directly inside the click handler (user gesture)
  $('trSave').addEventListener('click', () => {
    const key = keyEl.value.trim();
    if (!key) return;
    if (!api.permissions) return showError('trErrPermission');
    api.permissions.request({ origins: [deeplOrigin(key)] }).then((granted) => {
      if (!granted) return showError('trErrPermission');
      return api.storage.local.set({ deeplKey: key }).then(() => {
        keyEl.value = '';
        showError('');
        showState(true);
      });
    }, () => showError('trErrPermission'));
  });

  $('trRemoveKey').addEventListener('click', () => {
    api.storage.local.get({ deeplKey: '' }).then(({ deeplKey }) => {
      api.storage.local.remove('deeplKey');
      if (deeplKey && api.permissions) api.permissions.remove({ origins: [deeplOrigin(deeplKey)] }).catch(() => {});
      showError('');
      showState(false);
    });
  });
}
