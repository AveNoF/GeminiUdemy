(function () {
  const PANEL_HOST_ID = "udemy-gemini-bridge-host";
  const STORAGE_KEY = "udemy_gemini_bridge";
  const UI_KEY = "udemy_gemini_bridge_ui";

  const PANEL_CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .wrap {
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      width: 380px;
      max-height: 84vh;
      background: #fff;
      border: 2px solid #3c2db0;
      border-radius: 10px;
      box-shadow: 0 8px 28px rgba(0,0,0,.18);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .hdr {
      background: linear-gradient(135deg, #3c2db0, #5b4bdc);
      color: #fff;
      padding: 10px 12px;
      font-weight: 700;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .hdr small { font-weight: 500; opacity: .9; font-size: 11px; }
    .hdr-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .icon-btn {
      appearance: none;
      border: none;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background: rgba(255,255,255,.2);
      color: #fff;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
    }
    .icon-btn:hover { background: rgba(255,255,255,.35); }
    .wrap.is-hidden { display: none !important; }
    .fab {
      display: none;
      appearance: none;
      border: 2px solid #3c2db0;
      border-radius: 999px;
      padding: 10px 14px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      background: linear-gradient(135deg, #3c2db0, #5b4bdc);
      color: #fff;
      box-shadow: 0 4px 14px rgba(60,45,176,.35);
      white-space: nowrap;
    }
    .fab.is-visible { display: block; }
    .fab:hover { filter: brightness(1.06); }
    .disclaimer {
      margin: 0;
      padding: 8px 12px;
      font-size: 11px;
      line-height: 1.45;
      color: #444;
      background: #f6f4ff;
      border-bottom: 1px solid #e8e4ff;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 10px 12px;
      border-bottom: 1px solid #eee;
      align-items: center;
    }
    .toolbar-sub {
      padding-top: 0;
      margin-top: -4px;
    }
    .btn {
      appearance: none;
      border: none;
      border-radius: 6px;
      padding: 8px 12px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      background: #a435f0;
      color: #fff;
    }
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .btn.secondary { background: #ececec; color: #222; }
    .btn.danger { background: #fdecea; color: #7a0c0c; border: 1px solid #f3b4b4; }
    .chk { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #333; user-select: none; }
    .status {
      padding: 8px 12px;
      font-size: 12px;
      color: #333;
      background: #fafafa;
      border-bottom: 1px solid #eee;
      white-space: pre-wrap;
    }
    .body { padding: 10px 12px 12px; overflow: auto; flex: 1; }
    .banner {
      border: 1px solid #f0c36d;
      background: #fff8e6;
      color: #5c4200;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
      line-height: 1.45;
      margin-bottom: 10px;
    }
    .row { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 10px; }
    .sec { margin-bottom: 12px; }
    .sec h4 {
      margin: 0 0 6px;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: .04em;
      color: #5b4bdc;
    }
    .sec p, .sec pre, .raw {
      margin: 0;
      font-size: 13px;
      line-height: 1.55;
      color: #222;
      white-space: pre-wrap;
    }
    .raw {
      max-height: 220px;
      overflow: auto;
      background: #0b1020;
      color: #e8ecff;
      padding: 10px;
      border-radius: 8px;
      font-size: 12px;
    }
    details.acc { border: 1px solid #e6e6e6; border-radius: 8px; padding: 8px 10px; background: #fff; }
    details.acc summary { cursor: pointer; font-weight: 700; font-size: 13px; }
    .quiz-q { font-weight: 600; margin-bottom: 8px; }
    .opts { display: flex; flex-direction: column; gap: 6px; }
    .opt {
      text-align: left;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 8px 10px;
      background: #fff;
      cursor: pointer;
      font-size: 13px;
      line-height: 1.4;
    }
    .opt:hover { border-color: #a435f0; }
    .opt.correct { border-color: #1a7f37; background: #e9f7ee; }
    .opt.wrong { border-color: #c5221f; background: #fdecea; }
    .reveal { margin-top: 8px; }
    .err { color: #a40000; font-size: 13px; }
  `;

  function buildPromptPayload(scraped) {
    return [
      "【Udemy演習の抜粋】",
      scraped,
      "",
      "あなたは学習コーチです。上のUdemy演習について、次を厳守してください。",
      "- 元の設問に対する「正解の番号・正解文・正解コードそのもの」は書かない（ネタバレ禁止）。",
      "- ただし最後の ###CORRECT### では「あなたが新しく作った類題だけ」の正解を1文字で書く。",
      "",
      "必ず次のラベル行をこのまま順番通りに使い、ラベル以外の余計な前置きは出さない。",
      "（ラベルは大文字で統一。行頭に余計な空白を付けない。）",
      "",
      "###HINT###",
      "（考え方のヒント。2〜5文）",
      "",
      "###ANALYSIS###",
      "（間違いやすい論点・抜けがちな知識。2〜6文）",
      "",
      "###QUIZ###",
      "（類題の問題文。1問）",
      "",
      "###OPTIONS###",
      "A) ...",
      "B) ...",
      "C) ...",
      "D) ...",
      "",
      "###CORRECT###",
      "（A/B/C/D のいずれか1文字）",
      "",
      "###EXPLAIN###",
      "（類題の短い解説）",
      "",
      "###END###",
    ].join("\n");
  }

  function scrapeUdemyPage() {
    const chunks = [];

    const title =
      document.querySelector("[data-purpose='assessment-title']")?.innerText?.trim() ||
      document.querySelector("h1")?.innerText?.trim();
    if (title) chunks.push(`タイトル: ${title}`);

    const prose = document.querySelector(".prose")?.innerText?.trim();
    const qv = document.querySelector('[class*="question-viewer"]')?.innerText?.trim();
    const prompt = prose || qv;
    if (prompt) chunks.push(`問題文:\n${prompt}`);

    const listRoots = document.querySelectorAll(
      'ul[class*="answer-list"], ul[class*="mc-quiz-question"], [class*="answer-list"] ul, fieldset[class*="answer"] ul'
    );
    const seen = new Set();
    const options = [];
    listRoots.forEach((root) => {
      root.querySelectorAll("li, [role='radio'], [role='checkbox']").forEach((li) => {
        const t = li.innerText?.trim();
        if (!t || t.length > 800) return;
        const key = t.slice(0, 120);
        if (seen.has(key)) return;
        seen.add(key);
        options.push(t);
      });
    });
    if (options.length) {
      chunks.push(`選択肢:\n${options.map((t, i) => `${i + 1}. ${t}`).join("\n")}`);
    }

    const code = document.querySelector(
      "pre code, textarea[class*='code'], [class*='codemirror'], .CodeMirror"
    );
    const codeText = code?.innerText?.trim() || code?.value?.trim();
    if (codeText) chunks.push(`コード/記述欄:\n${codeText}`);

    return chunks.join("\n\n").trim();
  }

  function getSection(raw, name) {
    const upper = `###${name}###`;
    const lower = `###${String(name).toLowerCase()}###`;
    const startU = raw.indexOf(upper);
    const startL = raw.indexOf(lower);
    const start =
      startU === -1 ? startL : startL === -1 ? startU : Math.min(startU, startL);
    if (start === -1) return "";
    const tag = start === startU ? upper : lower;
    const from = start + tag.length;
    const rest = raw.slice(from);
    const m = rest.match(/###[A-Za-z]+###/);
    const endIdx = m ? m.index : rest.length;
    return rest.slice(0, endIdx).trim();
  }

  function parseOptionsBlock(block) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const opts = [];
    for (const line of lines) {
      let m = line.match(/^([A-Da-d])\)\s*(.+)$/);
      if (m) {
        opts.push({ key: m[1].toUpperCase(), text: m[2].trim() });
        continue;
      }
      m = line.match(/^([A-Da-d])[\.\:、，]\s*(.+)$/);
      if (m) {
        opts.push({ key: m[1].toUpperCase(), text: m[2].trim() });
        continue;
      }
      m = line.match(/^([A-Da-d])\s+(.+)$/);
      if (m && m[2].length > 2) {
        opts.push({ key: m[1].toUpperCase(), text: m[2].trim() });
      }
    }
    return opts;
  }

  function normalizeCorrectLetter(s) {
    const t = (s || "").trim();
    const m1 = t.match(/[ABCD]/i);
    if (m1) return m1[0].toUpperCase();
    const m2 = t.match(/正解\s*[:：]\s*([ABCD])/i);
    if (m2) return m2[1].toUpperCase();
    return "";
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseModelOutput(raw) {
    const hint = getSection(raw, "HINT");
    const analysis = getSection(raw, "ANALYSIS");
    const quiz = getSection(raw, "QUIZ");
    const optionsBlock = getSection(raw, "OPTIONS");
    const correctBlock = getSection(raw, "CORRECT");
    const explain = getSection(raw, "EXPLAIN");
    return {
      hint,
      analysis,
      quiz,
      options: parseOptionsBlock(optionsBlock),
      correctLetter: normalizeCorrectLetter(correctBlock),
      explain,
    };
  }

  function parsedLooksWeak(p) {
    const core = !!(p.hint || p.analysis || p.quiz);
    if (!core) return true;
    if (p.quiz && !p.options.length) return true;
    if (p.quiz && p.options.length && !p.correctLetter) return true;
    return false;
  }

  function renderParsed(root, parsed) {
    const hint = escapeHtml(parsed.hint);
    const analysis = escapeHtml(parsed.analysis);
    const quiz = escapeHtml(parsed.quiz);
    const explain = escapeHtml(parsed.explain);
    const correct = parsed.correctLetter;

    const optsHtml = parsed.options
      .map(
        (o) =>
          `<button type="button" class="opt" data-key="${o.key}"><b>${escapeHtml(
            o.key
          )}</b>) ${escapeHtml(o.text)}</button>`
      )
      .join("");

    root.innerHTML = `
      <div class="sec">
        <details class="acc" open>
          <summary>ヒント</summary>
          <p style="margin-top:8px">${hint || "（空）"}</p>
        </details>
      </div>
      <div class="sec">
        <details class="acc">
          <summary>解説（間違いやすい点）</summary>
          <p style="margin-top:8px">${analysis || "（空）"}</p>
        </details>
      </div>
      <div class="sec">
        <h4>類題</h4>
        <div class="quiz-q">${quiz || "（空）"}</div>
        <div class="opts" id="gh-quiz-opts">${optsHtml || "<p>選択肢を解析できませんでした。</p>"}</div>
        <div id="gh-quiz-result" class="status" style="display:none;margin-top:8px;border-radius:8px"></div>
        <div class="reveal">
          <button type="button" class="btn secondary" id="gh-reveal">正解と解説を見る</button>
        </div>
        <details class="acc" style="margin-top:10px">
          <summary>解説（類題）</summary>
          <p style="margin-top:8px" id="gh-explain-body">${explain || "（空）"}</p>
        </details>
      </div>
    `;

    const resultEl = root.querySelector("#gh-quiz-result");
    const explainBody = root.querySelector("#gh-explain-body");

    function markOptions(state, picked) {
      root.querySelectorAll(".opt").forEach((btn) => {
        const k = btn.getAttribute("data-key");
        btn.classList.remove("correct", "wrong");
        if (state === "answered") {
          if (k === correct) btn.classList.add("correct");
          else if (k === picked && picked !== correct) btn.classList.add("wrong");
        }
      });
    }

    root.querySelectorAll(".opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!correct) {
          resultEl.style.display = "block";
          resultEl.textContent =
            "正解ラベル（###CORRECT###）を読み取れませんでした。";
          return;
        }
        const picked = btn.getAttribute("data-key");
        markOptions("answered", picked);
        resultEl.style.display = "block";
        resultEl.textContent =
          picked === correct ? "正解です。" : `不正解です（正解は ${correct}）。`;
      });
    });

    root.querySelector("#gh-reveal")?.addEventListener("click", () => {
      if (!correct) return;
      markOptions("answered", "");
      resultEl.style.display = "block";
      resultEl.textContent = `正解: ${correct}`;
      if (explainBody && explain) explainBody.textContent = explain;
    });
  }

  function renderRawTools(root, raw) {
    const safe = escapeHtml(raw);
    root.innerHTML = `
      <div class="banner">モデル出力の区切り（###...###）が崩れている可能性があります。下の生テキストを確認し、「再パース」か Gemini 側の再生成を試してください。</div>
      <div class="row">
        <button type="button" class="btn secondary" id="gh-copy">生テキストをコピー</button>
        <button type="button" class="btn secondary" id="gh-reparse">再パース</button>
      </div>
      <pre class="raw" id="gh-raw">${safe}</pre>
    `;
    root.querySelector("#gh-copy")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(raw);
      } catch (_e) {
        prompt("コピーできませんでした。以下を手動コピーしてください:", raw);
      }
    });
    root.querySelector("#gh-reparse")?.addEventListener("click", () => {
      root.innerHTML = "";
      const parsed = parseModelOutput(raw);
      if (parsedLooksWeak(parsed)) {
        renderRawTools(root, raw);
        return;
      }
      renderParsed(root, parsed);
    });
  }

  function renderBody(bodyEl, raw) {
    bodyEl.innerHTML = "";
    const mount = document.createElement("div");
    bodyEl.appendChild(mount);
    const parsed = parseModelOutput(raw);
    if (parsedLooksWeak(parsed)) {
      const inner = document.createElement("div");
      mount.appendChild(inner);
      renderParsed(inner, parsed);
      const tools = document.createElement("div");
      mount.appendChild(tools);
      renderRawTools(tools, raw);
      return;
    }
    renderParsed(mount, parsed);
  }

  function phaseLabel(phase) {
    switch (phase) {
      case "queued":
        return "キュー送信済み。Gemini タブへ反映待ち…";
      case "waiting_model":
        return "プロンプト反映済み。モデル回答の生成を待っています…（手動取り込みも可）";
      case "done":
        return "取り込み完了";
      case "error":
        return "エラーが発生しました";
      default:
        return "待機中";
    }
  }

  function updateActionButtons(shadow, nv) {
    const importBtn = shadow.getElementById("gh-import");
    const cancelBtn = shadow.getElementById("gh-cancel");
    if (!importBtn || !cancelBtn) return;
    importBtn.disabled = nv.phase !== "waiting_model";
    cancelBtn.disabled = nv.phase !== "queued" && nv.phase !== "waiting_model";
  }

  function ensurePanel() {
    if (document.getElementById(PANEL_HOST_ID)) return;

    const host = document.createElement("div");
    host.id = PANEL_HOST_ID;
    host.style.cssText =
      "position:fixed;top:64px;right:16px;z-index:2147483646;pointer-events:auto;";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>${PANEL_CSS}</style>
      <button type="button" class="fab" id="gh-fab" title="学習パネルを開く">Gemini パネル</button>
      <div class="wrap" id="gh-wrap">
        <div class="hdr">
          <span>Gemini 学習パネル</span>
          <div class="hdr-actions">
            <small>v1.2</small>
            <button type="button" class="icon-btn" id="gh-close" title="パネルを閉じる" aria-label="パネルを閉じる">×</button>
          </div>
        </div>
        <p class="disclaimer">Gemini は AI であり誤ることがあります。Udemy の利用規約・試験ポリシー・コース規約を遵守してください。</p>
        <div class="toolbar">
          <button type="button" class="btn" id="gh-send">学習支援をリクエスト</button>
          <label class="chk"><input type="checkbox" id="gh-auto" /> Gemini で自動送信</label>
        </div>
        <div class="toolbar toolbar-sub">
          <button type="button" class="btn secondary" id="gh-import" disabled>手動で取り込む</button>
          <button type="button" class="btn danger" id="gh-cancel" disabled>取消</button>
        </div>
        <div class="status" id="gh-status">準備完了。演習画面でボタンを押してください。</div>
        <div class="body" id="gh-body"></div>
      </div>
    `;
    document.documentElement.appendChild(host);

    const statusEl = shadow.getElementById("gh-status");
    const bodyEl = shadow.getElementById("gh-body");
    const sendBtn = shadow.getElementById("gh-send");
    const autoEl = shadow.getElementById("gh-auto");
    const importBtn = shadow.getElementById("gh-import");
    const cancelBtn = shadow.getElementById("gh-cancel");
    const wrapEl = shadow.getElementById("gh-wrap");
    const fabEl = shadow.getElementById("gh-fab");
    const closeBtn = shadow.getElementById("gh-close");

    let sendCooldownUntil = 0;

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function setBusy(_busy) {
      /* 送信ボタンはフェーズでロックしない（上書きリクエスト可能） */
      if (sendBtn) sendBtn.disabled = false;
    }

    function saveUiPrefs(patch) {
      chrome.storage.local.get([UI_KEY], (d) => {
        const cur = d?.[UI_KEY] || {};
        chrome.storage.local.set({ [UI_KEY]: { ...cur, ...patch } });
      });
    }

    function setPanelOpen(open) {
      if (wrapEl) wrapEl.classList.toggle("is-hidden", !open);
      if (fabEl) fabEl.classList.toggle("is-visible", !open);
      saveUiPrefs({ panelOpen: open });
    }

    closeBtn?.addEventListener("click", () => setPanelOpen(false));
    fabEl?.addEventListener("click", () => setPanelOpen(true));

    chrome.storage.local.get([UI_KEY], (d) => {
      const ui = d?.[UI_KEY] || {};
      if (autoEl && ui.autoSend) autoEl.checked = true;
      setPanelOpen(ui.panelOpen !== false);
    });
    autoEl?.addEventListener("change", () => {
      saveUiPrefs({ autoSend: !!autoEl.checked });
    });

    importBtn?.addEventListener("click", () => {
      chrome.storage.local.get([STORAGE_KEY], (data) => {
        const b = data[STORAGE_KEY];
        if (!b || b.phase !== "waiting_model") return;
        chrome.storage.local.set(
          {
            [STORAGE_KEY]: {
              ...b,
              forceFinalize: true,
              updatedAt: Date.now(),
            },
          },
          () => setStatus("手動取り込みを依頼しました…")
        );
      });
    });

    cancelBtn?.addEventListener("click", () => {
      chrome.storage.local.remove(STORAGE_KEY, () => {
        updateActionButtons(shadow, { phase: "idle" });
        setStatus("取消しました。");
        bodyEl.innerHTML = "";
      });
    });

    sendBtn.addEventListener("click", () => {
      const now = Date.now();
      if (now < sendCooldownUntil) return;
      sendCooldownUntil = now + 900;

      const scraped = scrapeUdemyPage();
      if (!scraped) {
        alert(
          "演習テキストを自動取得できませんでした。別のクイズ画面か、ページの再読み込みを試してください。"
        );
        return;
      }

      const prompt = buildPromptPayload(scraped);
      const requestId =
        "req_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
      const autoSend = !!(autoEl && autoEl.checked);

      const bridge = {
        requestId,
        phase: "queued",
        prompt,
        rawResponse: "",
        draftResponse: "",
        errorMessage: null,
        autoSend,
        forceFinalize: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        injectedAt: null,
        modelSnapshotBefore: "",
      };

      setStatus(phaseLabel("queued"));
      bodyEl.innerHTML = "";
      updateActionButtons(shadow, bridge);

      chrome.storage.local.set({ [STORAGE_KEY]: bridge }, () => {
        chrome.runtime.sendMessage({ type: "ENSURE_GEMINI_TAB" }, (res) => {
          if (chrome.runtime.lastError) {
            setStatus("拡張機能メッセージ送信に失敗: " + chrome.runtime.lastError.message);
            updateActionButtons(shadow, { phase: "idle" });
            return;
          }
          if (!res?.ok) {
            setStatus("Gemini タブを開けませんでした。");
            updateActionButtons(shadow, { phase: "idle" });
            return;
          }
          setStatus(
            phaseLabel("queued") +
              (res.created ? "（新しい Gemini タブを開きました）" : "")
          );
        });
      });
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[STORAGE_KEY]) return;
      const nv = changes[STORAGE_KEY].newValue;
      if (!nv) {
        updateActionButtons(shadow, { phase: "idle" });
        setStatus("取消/完了により状態がクリアされました。");
        return;
      }

      updateActionButtons(shadow, nv);

      const draftNote =
        nv.phase === "waiting_model" && nv.draftResponse
          ? `\n（ドラフト ${nv.draftResponse.length} 文字）`
          : "";
      setStatus(
        (nv.errorMessage ? nv.errorMessage + "\n" : "") +
          phaseLabel(nv.phase) +
          draftNote
      );

      if (nv.phase === "error") {
        bodyEl.innerHTML = "";
        const wrap = document.createElement("div");
        wrap.innerHTML = `<p class="err">${escapeHtml(
          nv.errorMessage || "不明なエラー"
        )}</p>`;
        bodyEl.appendChild(wrap);
        if (nv.draftResponse && nv.draftResponse.length > 40) {
          const tools = document.createElement("div");
          bodyEl.appendChild(tools);
          renderRawTools(tools, nv.draftResponse);
          const hint = document.createElement("p");
          hint.className = "banner";
          hint.textContent =
            "タイムアウト等で止まった場合でも、ドラフトが残っていれば上の生テキストから学習を継続できます。";
          bodyEl.insertBefore(hint, tools);
        }
        return;
      }

      if (nv.phase === "done" && nv.rawResponse) {
        renderBody(bodyEl, nv.rawResponse);
      }
    });

    chrome.storage.local.get([STORAGE_KEY], (data) => {
      const b = data[STORAGE_KEY];
      if (!b) return;
      updateActionButtons(shadow, b);
      if (b.phase === "done" && b.rawResponse) {
        setStatus(phaseLabel("done"));
        renderBody(bodyEl, b.rawResponse);
      }
      if (b.phase === "waiting_model" || b.phase === "queued") {
        setStatus(phaseLabel(b.phase));
      }
      if (b.phase === "error") {
        setStatus((b.errorMessage || "") + "\n" + phaseLabel("error"));
        bodyEl.innerHTML = "";
        const wrap = document.createElement("div");
        wrap.innerHTML = `<p class="err">${escapeHtml(
          b.errorMessage || "不明なエラー"
        )}</p>`;
        bodyEl.appendChild(wrap);
        if (b.draftResponse && b.draftResponse.length > 40) {
          const hint = document.createElement("p");
          hint.className = "banner";
          hint.textContent = "ドラフトが残っています。必要ならコピーして別チャットへ。";
          bodyEl.appendChild(hint);
          const tools = document.createElement("div");
          bodyEl.appendChild(tools);
          renderRawTools(tools, b.draftResponse);
        }
      }
    });
  }

  console.log("Udemy Gemini Bridge: loaded (v1.2)");
  setInterval(ensurePanel, 2000);
})();
