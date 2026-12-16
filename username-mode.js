(() => {
  "use strict";

  const config = window.MYX2026_CONFIG || {};
  const endpoint = String(config.xApiEndpoint || "").trim().replace(/\/$/, "");
  const panel = document.getElementById("usernamePanel");
  const usernameInput = document.getElementById("username");
  if (!panel || !usernameInput || document.getElementById("xApiConnectBox")) return;

  const style = document.createElement("style");
  style.textContent = `
    .x-api-box{margin:18px 0 14px;padding:16px;border-radius:18px;border:1px solid #68e9ec45;background:linear-gradient(145deg,#68e9ec10,#9b7cff12)}
    .x-api-title{font-size:15px;font-weight:1000;margin:0 0 7px}
    .x-api-copy{font-size:11px;line-height:1.75;color:#d8d0e8;margin:0 0 12px}
    .x-api-field{display:grid;gap:6px;margin:11px 0}
    .x-api-field label{font-size:11px;font-weight:900;color:#fff}
    .x-api-field input{width:100%;box-sizing:border-box;background:#100d1d;color:#fff;border:1px solid #ffffff35;border-radius:11px;padding:12px;font:inherit}
    .x-api-check{display:flex;align-items:flex-start;gap:9px;color:#e8e0f2;font-size:11px;line-height:1.65;margin:12px 0}
    .x-api-check input{margin-top:3px;accent-color:#ff5ac8}
    .x-api-button{width:100%;border:0;border-radius:13px;padding:14px 16px;font-weight:1000;background:#68e9ec;color:#10212b}
    .x-api-button:disabled{opacity:.45;cursor:not-allowed}
    .x-api-status{font-size:11px;line-height:1.7;color:#b9b0ce;margin-top:10px;overflow-wrap:anywhere}
    .x-api-status.good{color:#8ff0c3}.x-api-status.error{color:#ff9cae}
    .x-api-progress{height:5px;border-radius:99px;background:#ffffff20;overflow:hidden;margin-top:10px;display:none}
    .x-api-progress span{display:block;width:38%;height:100%;background:linear-gradient(90deg,#ff5ac8,#f8eb68);animation:xapimove 1.1s ease-in-out infinite alternate}
    @keyframes xapimove{from{transform:translateX(-20%)}to{transform:translateX(190%)}}
    @media(prefers-reduced-motion:reduce){.x-api-progress span{animation:none}}
  `;
  document.head.append(style);

  const box = document.createElement("div");
  box.className = "x-api-box";
  box.id = "xApiConnectBox";
  box.innerHTML = `
    <p class="x-api-title">⚡ 公開投稿を自動取得</p>
    <p class="x-api-copy">X公式APIに接続し、2026年の公開投稿を最大1,000件取得して分析します。リプライを含み、リポストは除外します。鍵付きアカウントは対象外です。</p>
    <div class="x-api-field">
      <label for="xApiPin">管理者から案内されたテスト用アクセスPIN</label>
      <input id="xApiPin" type="password" autocomplete="off" placeholder="テスト用PIN（Xのパスワードではありません）">
    </div>
    <label class="x-api-check"><input id="xApiCostCheck" type="checkbox">
      <span>最大1,000件の場合、サイト管理者にX APIの読み取り料金が最大約5.01米ドル相当発生する可能性があることを確認しました。管理者から利用の案内があった場合のみ実行します。</span>
    </label>
    <button class="x-api-button" id="xApiFetchButton" type="button">公開投稿を取得して分析する</button>
    <div class="x-api-progress" id="xApiProgress"><span></span></div>
    <div class="x-api-status" id="xApiStatus" role="status" aria-live="polite"></div>
  `;

  const note = [...panel.querySelectorAll(".note")].find(el => el.textContent.includes("この段階ではユーザー名だけ"));
  if (note) panel.insertBefore(box, note);
  else panel.append(box);

  const button = box.querySelector("#xApiFetchButton");
  const pin = box.querySelector("#xApiPin");
  const costCheck = box.querySelector("#xApiCostCheck");
  const status = box.querySelector("#xApiStatus");
  const progress = box.querySelector("#xApiProgress");
  if (!endpoint) {
    button.disabled = true;
    status.textContent = "実データ取得サーバーは未設定です。Xの利用条件確認と、管理者による安全なAPIサーバー設定が完了するまで取得は行いません。サンプル表示は引き続き利用できます。";
  } else {
    status.textContent = "接続先が設定されています。管理者からテスト対象アカウントとPINの案内を受けた場合のみ利用してください。";
  }

  button.addEventListener("click", async () => {
    const username = String(usernameInput.value || "").trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{1,15}$/.test(username)) {
      status.className = "x-api-status error";
      status.textContent = "Xユーザー名は英数字と _ のみ、1〜15文字で入力してください。";
      return;
    }
    if (!endpoint) {
      status.className = "x-api-status error";
      status.textContent = "取得サーバーはまだ設定されていません。";
      return;
    }
    if (pin.value.length < 8) {
      status.className = "x-api-status error";
      status.textContent = "管理者から案内された8文字以上のテスト用PINを入力してください。";
      return;
    }
    if (!costCheck.checked) {
      status.className = "x-api-status error";
      status.textContent = "API利用料金について確認チェックを入れてください。";
      return;
    }

    button.disabled = true;
    progress.style.display = "block";
    status.className = "x-api-status";
    status.textContent = "Xでアカウントを確認し、2026年の公開投稿を取得しています…";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);

    try {
      const url = new URL(endpoint + "/api/x/2026");
      url.searchParams.set("username", username);
      const response = await fetch(url.toString(), {
        method: "GET",
        mode: "cors",
        cache: "no-store",
        headers: { "X-MYX-Access": pin.value },
        signal: controller.signal
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "投稿を取得できませんでした。");
      }
      if (!Array.isArray(payload.posts) || !payload.posts.length) {
        throw new Error("2026年の取得可能な公開投稿が見つかりませんでした。");
      }

      status.textContent = payload.fetched + "件取得しました。MY X 2026で集計しています…";
      const rows = payload.posts.map(post => ({
        tweet: {
          id_str: String(post.id || ""),
          created_at: post.created_at,
          full_text: post.text || "",
          favorite_count: post.public_metrics?.like_count,
          retweet_count: post.public_metrics?.retweet_count,
          reply_count: post.public_metrics?.reply_count,
          quote_count: post.public_metrics?.quote_count,
          in_reply_to_user_id: post.in_reply_to_user_id || "",
          entities: {
            user_mentions: (post.entities?.mentions || []).map(m => ({
              screen_name: m.username || "",
              id_str: m.id || ""
            }))
          },
          extended_entities: {
            media: (post.media_types || []).map(type => ({ type }))
          }
        }
      }));
      const normalized = window.MYX2026.normalizePosts([{ text: JSON.stringify(rows) }]);
      const result = window.MYX2026.analyze(normalized, payload.user?.username || username, {});
      window.MYX2026.showRecap(result, false);

      const badge = document.getElementById("dataBadge");
      const hint = document.getElementById("shareHint");
      if (badge) badge.textContent = payload.hasMore ? "X API DATA · 1,000 LIMIT" : "X API DATA";
      if (hint) {
        hint.textContent = "X公式APIで取得した公開投稿を集計しました。いいね・リポスト・返信数は取得時点の公開値で、投稿時点の履歴値ではありません。";
        if (payload.hasMore) hint.textContent += " 投稿数が上限に達したため、1,000件までの分析です。";
      }
      status.className = "x-api-status good";
      status.textContent = payload.fetched + "件の公開投稿を分析しました。";
    } catch (error) {
      status.className = "x-api-status error";
      status.textContent = error.name === "AbortError"
        ? "通信がタイムアウトしました。"
        : (error.message || "取得に失敗しました。");
    } finally {
      clearTimeout(timeout);
      progress.style.display = "none";
      button.disabled = false;
    }
  });
})();
