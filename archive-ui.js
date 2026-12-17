(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const setVisible = el => {
    if (!el) return;
    el.hidden = false;
    el.removeAttribute("aria-hidden");
    el.classList.remove("hidden","is-hidden","d-none");
    if (el.style && el.style.display === "none") el.style.removeProperty("display");
  };
  const hide = el => {
    if (!el) return;
    el.hidden = true;
    el.setAttribute("aria-hidden","true");
    el.style.setProperty("display","none","important");
  };

  function findZipInput() {
    const inputs = Array.from(document.querySelectorAll('input[type="file"]'));
    return inputs.find(el => /zip/i.test(el.accept || "") ||
      /zip|archive|アーカイブ/i.test((el.id || "") + " " + (el.name || ""))) ||
      (inputs.length === 1 ? inputs[0] : null);
  }

  function removeUsernameOnly() {
    ["usernamePanel","username","manualPosts","manualXSearch","manualAnalyzeBtn","manualStatus"].forEach(id => hide($(id)));

    const userText = /ユーザー名方式|公開投稿を選んで|手動入力|投稿を貼り付け|Xの公開検索|Xでこのアカウント.*検索|検索結果.*手動/i;
    document.querySelectorAll("button,a,[role='tab'],[data-bs-toggle='tab'],p,small,li,h2,h3,h4,.note").forEach(el => {
      const text = (el.textContent || "").trim();
      if (userText.test(text) && !/アーカイブ|ZIP/i.test(text)) hide(el);
    });
  }

  function showZipArea(input) {
    if (!input) return;
    // ZIP入力欄の祖先だけを復元する。ユーザー名専用欄は最後に再度隠す。
    let node = input;
    while (node && node !== document.body) {
      setVisible(node);
      node = node.parentElement;
    }
    removeUsernameOnly();
  }

  function addCreatorCard(input) {
    if (!input || $("myxArchiveCreator")) return;
    const root = document.querySelector("main") ||
      document.querySelector("#app, #root, .app, .container") || document.body;

    const card = document.createElement("section");
    card.id = "myxArchiveCreator";
    card.innerHTML = '<div class="myx-ac-icon">𝕏</div>' +
      '<div class="myx-ac-copy"><h2>2026年のまとめを作る</h2>' +
      '<p>Xからダウンロードした公式アーカイブZIPを選択してください。ZIPを解凍せずに読み込み、年間の投稿や活動を分析できます。</p>' +
      '<p class="myx-ac-privacy">🔒 ZIPはこのサイトのサーバーへ送信されず、この端末のブラウザ内で処理されます。</p>' +
      '<div class="myx-ac-status" id="myxArchiveFileName">まだZIPファイルが選択されていません。</div>' +
      '<button type="button" id="myxArchiveChoose">アーカイブZIPを選択する →</button></div>';
    const style = document.createElement("style");
    style.id = "myxArchiveCreatorStyle";
    style.textContent = '#myxArchiveCreator{display:flex;gap:16px;align-items:flex-start;max-width:760px;margin:18px auto;padding:22px;border:1px solid #68e9ec70;border-radius:22px;background:linear-gradient(140deg,#242044,#172d3c);color:#fff;box-shadow:0 14px 40px #0004}#myxArchiveCreator .myx-ac-icon{width:48px;height:48px;flex:0 0 48px;border-radius:15px;background:#68e9ec;color:#10212b;display:grid;place-items:center;font-size:25px;font-weight:1000}#myxArchiveCreator h2{font-size:21px;margin:0 0 8px}#myxArchiveCreator p{margin:5px 0 11px;color:#ded7ed;font-size:13px;line-height:1.8}#myxArchiveCreator .myx-ac-privacy{font-size:11px;color:#9ef0d0}#myxArchiveCreator .myx-ac-status{font-size:12px;color:#c8bddb;margin:12px 0;overflow-wrap:anywhere}#myxArchiveChoose{width:100%;border:0;border-radius:13px;padding:14px 18px;background:#f8eb68;color:#241b36;font-weight:1000;font-size:14px;cursor:pointer}@media(max-width:520px){#myxArchiveCreator{margin:12px;padding:17px;gap:12px}#myxArchiveCreator .myx-ac-icon{width:38px;height:38px;flex-basis:38px;font-size:20px}#myxArchiveCreator h2{font-size:18px}}';
    document.head.append(style);

    // メイン画面の最初に置き、ZIP選択が必ず見えるようにする。
    if (root.firstChild) root.insertBefore(card, root.firstChild);
    else root.append(card);

    $("myxArchiveChoose").addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      const status = $("myxArchiveFileName");
      if (status) status.textContent = input.files && input.files[0]
        ? "選択中: " + input.files[0].name + " — 読み込み処理を開始します。"
        : "まだZIPファイルが選択されていません。";
    });
  }

  function apply() {
    removeUsernameOnly();
    const input = findZipInput();
    if (input) {
      showZipArea(input);
      addCreatorCard(input);
    }
    document.documentElement.dataset.myxArchiveOnly = "true";
  }

  apply();
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; apply(); }, 80);
  });
  if (document.body) observer.observe(document.body,{childList:true,subtree:true});
  window.addEventListener("load",apply,{once:true});
  setTimeout(apply,250);
  setTimeout(apply,900);
})();