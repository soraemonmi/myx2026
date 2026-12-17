(() => {
  "use strict";
  const hide = el => {
    if (!el || el === document.body || el === document.documentElement) return;
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("display", "none", "important");
  };
  const terms = /ユーザー名\s*(?:方式|モード|だけ|から|を入力|を使う)|公開投稿を選んで|公開投稿.*分析|手動(?:入力|貼り付け|で選択)|投稿を貼り付け|Xの公開検索|Xでこのアカウント.*検索|検索結果.*貼り付け|検索画面で.*投稿|日付.*時刻.*本文.*入力|username\s*(?:mode|panel|search)|manual(?:posts|xsearch)/i;
  const ids = /username|manualposts|manualxsearch|usernamepanel/i;
  const archive = /アーカイブ|archive|\.zip/i;
  const label = el => [
    el.textContent || "", el.getAttribute("aria-label") || "",
    el.getAttribute("title") || "", el.getAttribute("aria-controls") || "",
    el.getAttribute("data-target") || "", el.id || "",
    typeof el.className === "string" ? el.className : ""
  ].join(" ");

  function removeUsernameMode() {
    // 入力欄・旧パネル・リンクを削除対象にする。
    ["usernamePanel","username","manualPosts","manualXSearch","manualAnalyzeBtn","manualStatus"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      hide(el.closest(".note, .field, .form-group, .input-group, .mode-card, .card, .panel, section") || el.parentElement);
      hide(el);
    });

    // IDやクラス名で判別できるユーザー名モードの要素を隠す。
    document.querySelectorAll("[id], [class]").forEach(el => {
      const name = String(el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
      if (ids.test(name)) hide(el);
    });

    // タブやボタンなどの切り替え導線を取り除く。
    document.querySelectorAll("button,a,[role='tab'],[data-bs-toggle='tab'],label").forEach(el => {
      const value = label(el);
      if (terms.test(value) && !archive.test(value)) hide(el);
      if (/x\.com\/search/i.test(el.getAttribute("href") || "")) hide(el);
    });

    // 説明、見出し、注意書き、モードカードに残った文章を取り除く。
    document.querySelectorAll("p,small,li,h1,h2,h3,h4,h5,h6,.note,.help,.description,[class*='mode'],[class*='option'],[class*='source'],[class*='method']").forEach(el => {
      const value = label(el);
      if (!terms.test(value)) return;
      if (archive.test(value) && el.querySelector('input[type="file"]')) return;
      hide(el);
      const parent = el.parentElement;
      if (parent && parent !== document.body) {
        const parentValue = (parent.textContent || "").trim();
        const parentName = String(parent.id || "") + " " +
          (typeof parent.className === "string" ? parent.className : "");
        if (parentValue.length < 900 && /note|mode|option|source|method|card|manual|username/i.test(parentName)) hide(parent);
      }
    });

    document.documentElement.dataset.myxArchiveOnly = "true";
  }

  removeUsernameMode();
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; removeUsernameMode(); }, 80);
  });
  if (document.body) observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  window.addEventListener("load",removeUsernameMode,{once:true});
  setTimeout(removeUsernameMode,300);
  setTimeout(removeUsernameMode,1000);
})();