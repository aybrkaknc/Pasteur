// Shows a badge on the toolbar icon of tabs whose page blocks right click or selection,
// and translates text with DeepL on behalf of the bubble (the API is not open to page-style CORS).
// Tab-specific badge values reset by themselves when the tab navigates.
const api = globalThis.browser || globalThis.chrome;

// Free keys end in ":fx" and use their own host
function deeplEndpoint(key) {
  return (key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com') + '/v2/translate';
}

const DEEPL_ERRORS = { 403: 'invalidKey', 429: 'tooMany', 456: 'quota' };

async function translate(text, target) {
  const { deeplKey } = await api.storage.local.get({ deeplKey: '' });
  if (!deeplKey) return { ok: false, error: 'noKey' };
  try {
    const res = await fetch(deeplEndpoint(deeplKey), {
      method: 'POST',
      headers: {
        'Authorization': 'DeepL-Auth-Key ' + deeplKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: [text], target_lang: target })
    });
    if (!res.ok) return { ok: false, error: DEEPL_ERRORS[res.status] || 'failed' };
    const data = await res.json();
    const t = data.translations && data.translations[0];
    if (!t) return { ok: false, error: 'failed' };
    return { ok: true, text: t.text, detected: t.detected_source_language };
  } catch (e) {
    return { ok: false, error: 'network' };
  }
}

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return false;
  // Sent by the bubble's translation card; onMessage only receives this extension's own messages
  if (msg.pasteur === 'translate') {
    if (typeof msg.text !== 'string' || typeof msg.target !== 'string') return false;
    translate(msg.text, msg.target).then(sendResponse);
    return true; // Async reply
  }
  if (!sender.tab) return false;
  const tabId = sender.tab.id;
  if (msg.pasteur === 'blocked') {
    api.action.setBadgeText({ tabId, text: '!' });
    api.action.setBadgeBackgroundColor({ tabId, color: '#e8590c' });
  } else if (msg.pasteur === 'unblocked') {
    api.action.setBadgeText({ tabId, text: '' });
  }
  return false;
});
