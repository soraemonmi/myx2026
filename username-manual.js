(() => {
  "use strict";

  // 旧バンドルとの互換性のためファイル名は維持し、現在はアーカイブ専用モードを有効にする。
  const $ = id => document.getElementById(id);
  const hide = el => {
    if (!el) return;
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("display", "none", "important");
  };
  const show = el => {
    if (!el) return;
    el.hidden = false;
    el.removeAttribute("aria-hidden");
    el.classList.remove("hidden", "is-hidden", "d-none");
    if (el.style.display === "none") el.style.removeProperty("display");
  };
  const labelOf = el => [
    el.textContent || "",
    el.getAttribute("aria-label") || "",
    el.getAttribute("title") || "",
    el.getAttribute("aria-controls") || "",
    el.getAttribute("data-target") || "",
    el.id || ""
  ].join(" ");
  const userModePattern = /ユーザー名|公開投稿|手動入力|username|manualposts|manualxsearch/i;
  const archivePattern = /アーカイブ|archive|\.zip|ZIP/i;
  const actionPattern = /ファイルを選択|ZIPを選択|読み込む|アップロード|解析する|分析する/i;

  function applyArchiveOnly() {
    const usernamePanel = $("usernamePanel");
    hide(usernamePanel);

    // ユーザー名モードのタブ・切替ボタンだけを隠す。
    const controls = Array.from(document.querySelectorAll("button, a, [role='tab'], [data-bs-toggle='tab']"));
    for (const el of controls) {
      const label = labelOf(el);
      if (userModePattern.test(label) && !archivePattern.test(label)) hide(el);
    }

    // アーカイブ切替タブが存在し、まだ別モードが選ばれている場合はアーカイブを選択する。
    const archiveTab = controls.find(el => {
      const label = labelOf(el);
      const isTab = el.getAttribute("role") === "tab" ||
        el.hasAttribute("aria-controls") ||
        el.hasAttribute("data-target") ||
        /tab|mode|switch/i.test(String(el.className || ""));
      return isTab && archivePattern.test(label) && !actionPattern.test(label) && !el.disabled;
    });
    if (archiveTab && !archiveTab.dataset.myxArchiveSelected) {
      archiveTab.dataset.myxArchiveSelected = "1";
      archiveTab.click();
    }

    // 既知のアーカイブパネルIDがあれば表示する。
    const archivePanel =
      $("archivePanel") ||
      $("archiveZipPanel") ||
      $("zipPanel") ||
      $("archiveModePanel");
    if (archivePanel) show(archivePanel);

    // ZIP入力欄を含むアーカイブ領域が非表示なら表示する。
    const fileInputs = Array.from(document.querySelectorAll('input[type="file"]'));
    const zipInput = fileInputs.find(el => /zip/i.test(el.accept || "") || /zip|archive/i.test(labelOf(el))) ||
      (fileInputs.length === 1 ? fileInputs[0] : null);
    if (zipInput) {
      let node = zipInput.parentElement;
      let archiveRoot = null;
      while (node && node !== document.body) {
        const identity = String(node.id || "") + " " + String(node.className || "");
        const text = node.textContent || "";
        if (/archive|zip|アーカイブ/i.test(identity) ||
            (/アーカイブ|ZIP/i.test(text) && node.querySelector('input[type="file"]'))) {
          archiveRoot = node;
          break;
        }
        node = node.parentElement;
      }
      if (archiveRoot) {
        show(archiveRoot);
        let parent = archiveRoot.parentElement;
        while (parent && parent !== document.body) {
          if (parent.hidden || getComputedStyle(parent).display === "none") show(parent);
          parent = parent.parentElement;
        }
      }
    }

    // 共有カードの最終スライドが小さい画面でも読めるようにする既存調整を維持。
    let style = $("myxArchiveOnlyStyle");
    if (!style) {
      style = document.createElement("style");
      style.id = "myxArchiveOnlyStyle";
      style.textContent = '.slide.s6[data-slide="16"]{min-height:760px;overflow-y:auto}';
      document.head.append(style);
    }
    document.documentElement.dataset.myxArchiveOnly = "true";
  }

  applyArchiveOnly();
  // 画面側の初期化処理が後から表示状態を設定する場合にもZIP専用状態を保つ。
  window.addEventListener("load", applyArchiveOnly, { once: true });
  setTimeout(applyArchiveOnly, 250);
  setTimeout(applyArchiveOnly, 900);
})();