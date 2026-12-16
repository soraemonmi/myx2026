(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const panel = $("usernamePanel");
  if (!panel || $("manualPosts")) return;

  const style = document.createElement("style");
  style.textContent = ".manual-box{margin:16px 0 14px;padding:17px;border:1px solid #68e9ec45;border-radius:18px;background:linear-gradient(145deg,#68e9ec10,#9b7cff12)}.manual-box h3{font-size:16px;margin:0 0 7px}.manual-box p{font-size:11px;line-height:1.75;color:#d5cce7}.manual-box textarea{display:block;width:100%;min-height:185px;box-sizing:border-box;resize:vertical;background:#100d1d;color:#fff;border:1px solid #ffffff35;border-radius:13px;padding:13px;font:12px/1.75 ui-monospace,monospace}.manual-box .manual-link{display:inline-flex;align-items:center;gap:7px;margin:5px 0 12px;padding:10px 13px;border-radius:12px;background:#68e9ec;color:#10212b;font-size:12px;font-weight:1000;text-decoration:none}.manual-box .manual-primary{width:100%;margin-top:12px;border:0;border-radius:13px;padding:14px 16px;font-weight:1000;background:#f8eb68;color:#291d35}.manual-box .manual-status{font-size:11px;line-height:1.7;color:#c4bbd5;overflow-wrap:anywhere;margin-top:10px}.manual-box .manual-status.good{color:#8ff0c3}.manual-box .manual-status.error{color:#ff9cae}.manual-box .manual-help{padding:11px 13px;border-radius:12px;background:#ffffff0b;color:#cfc5df}.manual-box code{color:#fff0a6}";
  document.head.append(style);
  style.textContent += '.slide.s6[data-slide="16"]{min-height:760px;overflow-y:auto}';

  const box = document.createElement("div");
  box.className = "manual-box";
  box.innerHTML = '<h3>🔎 公開投稿を選んで分析</h3><p>ユーザー名から2026年の公開投稿をXで検索し、分析したい投稿を選んで貼り付けます。投稿データはこの端末のブラウザ内だけで集計します。</p><a class="manual-link" id="manualXSearch" href="https://x.com/search" target="_blank" rel="noopener noreferrer">𝕏 Xでこのアカウントの2026年投稿を検索 ↗</a><p class="manual-help">Xの検索結果で投稿日時と本文を確認し、下の形式で1投稿ずつ入力してください。<br><code>2026-03-15 18:30 | 今日はゲームをした！</code><br><code>2026-03-16 21:05 | このイラストお気に入り！</code></p><label for="manualPosts" class="field-label">投稿データ（最大1,000件）</label><textarea id="manualPosts" spellcheck="false" placeholder="2026-03-15 18:30 | 今日はゲームをした！\n2026-03-16 21:05 | このイラストお気に入り！"></textarea><button type="button" class="manual-primary" id="manualAnalyzeBtn">貼り付けた投稿を分析する →</button><div class="manual-status" id="manualStatus" role="status" aria-live="polite">日付・時刻・本文を「YYYY-MM-DD HH:mm | 本文」の形式で1行ずつ入力してください。</div><p>※この方法では入力した投稿だけが分析対象です。検索結果の全件自動取得ではありません。いいね・リポスト数は集計せず、投稿時刻や言葉の傾向を分析します。AI APIは使わず、すべてブラウザ内で無料集計します。</p>';

  const note = Array.from(panel.querySelectorAll(".note")).find(el => el.textContent.includes("この段階ではユーザー名だけ"));
  if (note) note.replaceWith(box);
  else panel.append(box);

  const username = $("username");
  const link = $("manualXSearch");
  const textarea = $("manualPosts");
  const button = $("manualAnalyzeBtn");
  const status = $("manualStatus");

  function updateSearchLink() {
    const handle = String(username ? username.value : "").trim().replace(/^@/, "");
    if (/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
      const query = "from:" + handle + " since:2026-01-01 until:2027-01-01";
      link.href = "https://x.com/search?q=" + encodeURIComponent(query) + "&src=typed_query&f=live";
      link.style.opacity = "1";
      link.style.pointerEvents = "auto";
    } else {
      link.href = "https://x.com/search?q=" + encodeURIComponent("since:2026-01-01 until:2027-01-01") + "&src=typed_query&f=live";
      link.style.opacity = ".7";
    }
  }
  if (username) username.addEventListener("input", updateSearchLink);
  updateSearchLink();

  function parsePostLine(line, index) {
    const separator = line.indexOf("|");
    if (separator < 0) return { error: "「|」で日付・時刻と本文を区切ってください。" };
    const stamp = line.slice(0, separator).trim();
    const body = line.slice(separator + 1).trim();
    const match = stamp.match(/^(2026)[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})$/);
    if (!match) return { error: "日付・時刻は「2026-03-15 18:30」の形式にしてください。" };
    const month = Number(match[2]), day = Number(match[3]), hour = Number(match[4]), minute = Number(match[5]);
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return { error: "日付または時刻が正しくありません。" };
    if (!body) return { error: "投稿本文が空です。" };
    if (body.length > 10000) return { error: "1件の本文が長すぎます。" };
    const local = new Date("2026-" + String(month).padStart(2,"0") + "-" + String(day).padStart(2,"0") + "T" + String(hour).padStart(2,"0") + ":" + String(minute).padStart(2,"0") + ":00+09:00");
    const localParts = new Date(local.getTime() + 9 * 60 * 60 * 1000);
    if (!Number.isFinite(local.getTime()) || localParts.getUTCFullYear() !== 2026 || localParts.getUTCMonth() !== month - 1 || localParts.getUTCDate() !== day || localParts.getUTCHours() !== hour || localParts.getUTCMinutes() !== minute) {
      return { error: "実在しない日付です。" };
    }
    return { tweet: { id_str: "manual-" + index, created_at: local.toISOString(), full_text: body } };
  }

  button.addEventListener("click", () => {
    const handle = String(username ? username.value : "").trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
      status.className = "manual-status error";
      status.textContent = "先にXのユーザー名を正しく入力してください。";
      return;
    }
    const lines = textarea.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length) {
      status.className = "manual-status error";
      status.textContent = "分析する投稿を入力してください。";
      return;
    }
    if (lines.length > 1000) {
      status.className = "manual-status error";
      status.textContent = "一度に分析できるのは最大1,000件です。";
      return;
    }
    const rows = [], errors = [];
    lines.forEach((line, index) => {
      const parsed = parsePostLine(line, index + 1);
      if (parsed.error) errors.push((index + 1) + "行目：" + parsed.error);
      else rows.push(parsed);
    });
    if (errors.length) {
      status.className = "manual-status error";
      status.textContent = errors.slice(0, 4).join(" ") + (errors.length > 4 ? " ほか" + (errors.length - 4) + "件。" : "");
      return;
    }
    try {
      if (!window.MYX2026 || !window.MYX2026.normalizePosts || !window.MYX2026.analyze || !window.MYX2026.showRecap) {
        throw new Error("分析機能を読み込めませんでした。ページを再読み込みしてください。");
      }
      const normalized = window.MYX2026.normalizePosts([{ text: JSON.stringify(rows) }]);
      const data = window.MYX2026.analyze(normalized, handle, {});
      window.MYX2026.showRecap(data, false);
      const badge = $("dataBadge");
      if (badge) badge.textContent = "SELECTED PUBLIC POSTS";
      const bestText = $("bestPostText");
      if (bestText) bestText.textContent = "貼り付けた投稿には反応数が含まれていないため、人気順は判定できません。投稿内容のハイライトを確認してね。";
      const topFoot = $("topPostsFoot");
      if (topFoot) topFoot.textContent = "手動入力には反応数が含まれないため、人気順ランキングは対象外です。";
      const hint = $("shareHint");
      if (hint) hint.textContent = "Xの公開検索から選んで入力した投稿 " + rows.length + "件を、この端末のブラウザ内で集計しました。反応数は入力されていないため、人気順ランキングは表示しません。";
      status.className = "manual-status good";
      status.textContent = rows.length + "件の投稿を分析しました。";
    } catch (error) {
      status.className = "manual-status error";
      status.textContent = error.message || "分析に失敗しました。";
    }
  });
})();