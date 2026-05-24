(function () {
  const STORAGE_KEY = "udemy_gemini_bridge";
  const POLL_MS = 700;
  const TIMEOUT_MS = 360000;
  const STABLE_NEED = 5;
  const DRAFT_MIN_INTERVAL_MS = 1100;

  let trackedRequestId = null;
  let lastStable = "";
  let stableCount = 0;
  let lastDraftWriteAt = 0;

  function findComposerInput() {
    const selectors = [
      "div[role='textbox'][contenteditable='true']",
      "rich-textarea div[contenteditable='true']",
      "div.ql-editor[contenteditable='true']",
      "div[contenteditable='true']",
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.isContentEditable) return el;
    }
    return null;
  }

  function findSendButton() {
    const candidates = [...document.querySelectorAll("button[aria-label]")].filter(
      (b) => {
        const a = (b.getAttribute("aria-label") || "").toLowerCase();
        return (
          a.includes("send") ||
          a.includes("送信") ||
          a.includes("submit") ||
          a.includes("メッセージを送信")
        );
      }
    );
    return candidates[0] || null;
  }

  function isStopVisible() {
    return !!document.querySelector(
      'button[aria-label*="Stop" i], button[aria-label*="停止"], button[aria-label*="中断"]'
    );
  }

  function pasteIntoContentEditable(el, text) {
    el.focus();
    try {
      const ok = document.execCommand("selectAll", false, null);
      if (ok) document.execCommand("insertText", false, text);
      if (ok) return true;
    } catch (_e) {
      /* ignore */
    }
    el.innerText = text;
    el.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        cancelable: true,
        inputType: "insertText",
        data: text,
      })
    );
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function extractLastModelText() {
    const strategies = [
      () => {
        const nodes = document.querySelectorAll(
          '[data-message-author-role="model"]'
        );
        if (!nodes.length) return "";
        return nodes[nodes.length - 1].innerText?.trim() || "";
      },
      () => {
        const nodes = document.querySelectorAll(".model-response-text");
        if (!nodes.length) return "";
        return nodes[nodes.length - 1].innerText?.trim() || "";
      },
      () => {
        const nodes = document.querySelectorAll(
          "message-content, [class*='message-content']"
        );
        if (!nodes.length) return "";
        return nodes[nodes.length - 1].innerText?.trim() || "";
      },
    ];
    for (const fn of strategies) {
      const t = fn();
      if (t && t.length > 30) return t;
    }
    return "";
  }

  function hasAllMarkers(t) {
    return [
      "###HINT###",
      "###ANALYSIS###",
      "###QUIZ###",
      "###OPTIONS###",
      "###CORRECT###",
      "###EXPLAIN###",
    ].every((m) => t.includes(m));
  }

  function shouldFinalize(text) {
    if (!text) return false;
    if (text.includes("###END###") && text.includes("###HINT###")) return true;
    if (
      hasAllMarkers(text) &&
      stableCount >= STABLE_NEED &&
      !isStopVisible() &&
      text.length > 120
    ) {
      return true;
    }
    return false;
  }

  function pickLonger(a, b) {
    const sa = String(a || "");
    const sb = String(b || "");
    return sa.length >= sb.length ? sa : sb;
  }

  function patchBridge(update) {
    chrome.storage.local.get([STORAGE_KEY], (data) => {
      const cur = data[STORAGE_KEY];
      if (!cur) return;
      if (update.requestId && cur.requestId !== update.requestId) return;
      const next = { ...cur, ...update, updatedAt: Date.now() };
      chrome.storage.local.set({ [STORAGE_KEY]: next });
    });
  }

  function failBridge(message) {
    chrome.storage.local.get([STORAGE_KEY], (data) => {
      const cur = data[STORAGE_KEY];
      if (!cur) return;
      chrome.storage.local.set({
        [STORAGE_KEY]: {
          ...cur,
          phase: "error",
          errorMessage: message,
          updatedAt: Date.now(),
        },
      });
    });
  }

  setInterval(() => {
    chrome.storage.local.get([STORAGE_KEY], (data) => {
      const bridge = data[STORAGE_KEY];
      if (!bridge) {
        trackedRequestId = null;
        lastStable = "";
        stableCount = 0;
        lastDraftWriteAt = 0;
        return;
      }

      if (bridge.requestId !== trackedRequestId) {
        trackedRequestId = bridge.requestId;
        lastStable = "";
        stableCount = 0;
        lastDraftWriteAt = 0;
      }

      if (bridge.phase === "queued") {
        const input = findComposerInput();
        if (!input) return;

        const snapshot = extractLastModelText();
        pasteIntoContentEditable(input, bridge.prompt);
        patchBridge({
          phase: "waiting_model",
          injectedAt: Date.now(),
          errorMessage: null,
          requestId: bridge.requestId,
          modelSnapshotBefore: snapshot,
          draftResponse: "",
          forceFinalize: false,
        });

        if (bridge.autoSend) {
          window.setTimeout(() => {
            const btn = findSendButton();
            if (btn && !btn.disabled) btn.click();
          }, 250);
        }
        return;
      }

      if (bridge.phase !== "waiting_model") return;

      const t = Date.now();
      if (bridge.injectedAt && t - bridge.injectedAt > TIMEOUT_MS) {
        failBridge(
          "タイムアウトしました。Gemini で送信できているか、ログイン状態を確認してください。"
        );
        return;
      }

      if (bridge.forceFinalize) {
        const live = extractLastModelText();
        const body = pickLonger(live, bridge.draftResponse).trim();
        if (!body || body.length < 8) {
          patchBridge({
            forceFinalize: false,
            requestId: bridge.requestId,
            errorMessage: null,
          });
          return;
        }
        patchBridge({
          phase: "done",
          rawResponse: body,
          errorMessage: null,
          requestId: bridge.requestId,
          forceFinalize: false,
        });
        return;
      }

      if (bridge.injectedAt && t - bridge.injectedAt < 1200) {
        return;
      }

      const text = extractLastModelText();
      if (
        typeof bridge.modelSnapshotBefore === "string" &&
        bridge.modelSnapshotBefore.length > 0 &&
        text === bridge.modelSnapshotBefore
      ) {
        return;
      }

      if (text && text.length > 40 && text !== bridge.draftResponse) {
        if (t - lastDraftWriteAt >= DRAFT_MIN_INTERVAL_MS) {
          lastDraftWriteAt = t;
          patchBridge({ draftResponse: text, requestId: bridge.requestId });
        }
      }

      if (text === lastStable) stableCount += 1;
      else {
        lastStable = text;
        stableCount = 1;
      }

      if (shouldFinalize(text)) {
        patchBridge({
          phase: "done",
          rawResponse: text,
          errorMessage: null,
          requestId: bridge.requestId,
          forceFinalize: false,
        });
      }
    });
  }, POLL_MS);

  console.log("Gemini bridge: polling for", STORAGE_KEY);
})();
