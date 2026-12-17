(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const hide = el => {
    if (!el || el === document.body || el === document.documentElement) return;
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("display", "none", "important");
  };
  const labelOf = el => [
    el.textContent || "",
    el.getAttribute("aria-label") || "",
    el.getAttribute("title") || "",
    el.getAttribute("aria-controls") || "",
    el.getAttribute("data-target") || "",
    el.id || "",
    typeof el.className === "string" ? el.className : ""
  ].join(" ");

  // ユーザー名・公開検索・手入力の案内と操作をまとめて対象にする。
  const userModeCopy = /ユーザー名\s*(?:方式|モード|だけ|から|を入力|を使う)|公開投稿を選んで|公開投稿.*分析|手動(?:入力|貼り付け|で選択)|投稿を貼り付け|Xの公開検索|Xでこのアカウント.*検索|検索結果.*貼り付け|検索画面で.*投稿|日付.*時刻.*本文.*入力|username\s*(?:mode|panel|search)|manual(?:posts|xsearch)/i;
  const userModeIdentity = /username|manualposts|manualxsearch|usernamepanel/i;
  const archiveWords = /アーカイブ|archive|\.zip/i;

  function hideUserMode() {
    // 旧ユーザー名パネルと、その入力欄・関連リンクを非表示にする。
    ["usernamePanel", "username", "manualPosts", "manualXSearch", "manualAnalyzeBtn", "manualStatus"].forEach(id => {
      const el = $(id);
      if (!el) return;
      const wrap = el.closest(".note, .field, .form-group, .input-group, .mode-card, .card, .panel, section") || el.parentElement;
      hide(wrap);
      hide(el);
    });

    // 識別子にユーザー名・手入力モードを含む要素を隠す。
    document.querySelectorAll("[id], [class]").forEach(el => {
      const identity = String(el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
      if (userModeIdentity.test(identity)) hide(el);
    });

    // タブ・ボタン・リンク上のユーザー名モード導線を隠す。
    document.querySelectorAll("button, a, [role='tab'], [data-bs-toggle='tab'], label").forEach(el => {
      const label = labelOf(el);
      if (userModeCopy.test(label) && !archiveWords.test(label)) hide(el);
      const href = el.getAttribute("href") || "";
      if (/x\.com\/search/i.test(href)) hide(el);
    });

    // 本文に残っている説明文・案内カード・注意書きを隠す。
    const candidates = document.querySelectorAll(
      "p, small, li, h1, h2, h3, h4, h5, h6, .note, .help, .description, " +
      "[class*='mode'], [class*='option'], [class*='source'], [class*='method']"
    );
    candidates.forEach(el => {
      const label = labelOf(el);
      if (!userModeCopy.test(label)) return;
      // ZIP選択欄を含む案内は残す。
      if (archiveWords.test(label) && el.querySelector('input[type="file"]')) return;
      hide(el);
      const parent = el.parentElement;
      if (parent && parent !== document.body) {
        const parentText = (parent.textContent || "").trim();
        const parentIdentity = String(parent.id || "") + " " +
          (typeof parent.className === "string" ? parent.className : "");
        if (parentText.length < 900 &&
            (userModeIdentity.test(parentIdentity) || /note|mode|option|source|method|card/i.test(parentIdentity))) {
          hide(parent);
        }
      }
    });

    // アーカイブモードがタブとして存在する場合は選択状態にする。
    const tabs = Array.from(document.querySelectorAll("button, a, [role='tab'], [data-bs-toggle='tab']"));
    const archiveTab = tabs.find(el => {
      const label = labelOf(el);
      const isTab = el.getAttribute("role") === "tab" ||
        el.hasAttribute("aria-controls") ||
        el.hasAttribute("data-target") ||
        /tab|mode|switch/i.test(String(el.className || ""));
      return isTab && archiveWords.test(label) && !/ファイルを選択|ZIPを選択|読み込む|アップロード|解析する|分析する/i.test(label) && !el.disabled;
    });
    if (archiveTab && !archiveTab.dataset.myxArchiveSelected) {
      archiveTab.dataset.myxArchiveSelected = "1";
      archiveTab.click();
    }

    document.documentElement.dataset.myxArchiveOnly = "true";
  }

  hideUserMode();

  // 初期化後に表示状態が戻されても、ユーザー名関連の表示を再び隠す。
  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      hideUserMode();
    }, 60);
  });
  if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  window.addEventListener("load", hideUserMode, { once: true });
  setTimeout(hideUserMode, 300);
  setTimeout(hideUserMode, 1000);
})();