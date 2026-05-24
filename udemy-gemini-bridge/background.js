const GEMINI_URL_PREFIX = "https://gemini.google.com";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "ENSURE_GEMINI_TAB") return;

  chrome.tabs.query({ url: `${GEMINI_URL_PREFIX}/*` }, (tabs) => {
    if (chrome.runtime.lastError) {
      sendResponse({ ok: false, error: chrome.runtime.lastError.message });
      return;
    }
    if (!Array.isArray(tabs)) {
      sendResponse({ ok: false, error: "tabs query failed" });
      return;
    }
    if (tabs?.length) {
      const t = tabs[0];
      chrome.tabs.update(t.id, { active: true }, () => {
        const err = chrome.runtime.lastError;
        if (err) {
          sendResponse({ ok: false, error: err.message });
          return;
        }
        if (t.windowId != null) {
          chrome.windows.update(t.windowId, { focused: true });
        }
        sendResponse({ ok: true, created: false, tabId: t.id });
      });
    } else {
      chrome.tabs.create({ url: `${GEMINI_URL_PREFIX}/app`, active: true }, (tab) => {
        const err = chrome.runtime.lastError;
        if (err) {
          sendResponse({ ok: false, error: err.message });
          return;
        }
        sendResponse({ ok: true, created: true, tabId: tab?.id });
      });
    }
  });

  return true;
});
