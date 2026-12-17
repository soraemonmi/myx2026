(() => {
  "use strict";
  const hide = el => {
    if (!el || el === document.body || el === document.documentElement) return;
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("display", "none", "important");
  };

  // ユーザー名モードの専用パネルだけを隠す。
  ["usernamePanel","username","manualPosts","manualXSearch","manualAnalyzeBtn","manualStatus"].forEach(id => {
    const el = document.getElementById(id);
    if (el) hide(el);
  });

  // ユーザー名検索・手入力の専用ボタンやリンクだけを隠す。
  const pattern = /ユーザー名方式|公開投稿を選んで|手動入力|投稿を貼り付け|Xの公開検索|Xでこのアカウント.*検索/i;
  document.querySelectorAll("button,a,[role='tab'],[data-bs-toggle='tab']").forEach(el => {
    const text = (el.textContent || "") + " " + (el.getAttribute("aria-label") || "");
    if (pattern.test(text) && !/アーカイブ|ZIP/i.test(text)) hide(el);
  });
})();