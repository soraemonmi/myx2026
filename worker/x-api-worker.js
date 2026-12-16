const POST_LIMIT = 1000;
const YEAR_START = "2026-01-01T00:00:00Z";
const POST_UNIT_USD = 0.005;
const USER_UNIT_USD = 0.01;

function json(body, status, origin, env) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, max-age=0",
    "Pragma": "no-cache",
    "Vary": "Origin"
  };
  if (origin && origin === env.ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "X-MYX-Access, Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function cleanError(status) {
  if (status === 401) return "X APIの認証情報を確認してください。";
  if (status === 402) return "X APIの利用クレジットが不足しています。";
  if (status === 403) return "X APIでこのアカウントの投稿を取得できません。鍵付きアカウントなどはアーカイブ方式を使ってください。";
  if (status === 429) return "X APIの利用上限に達しました。時間をおいてから試してください。";
  return "X APIとの通信に失敗しました。管理者が設定を確認してください。";
}

async function xGet(url, token) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(cleanError(response.status));
    error.status = response.status;
    throw error;
  }
  return payload;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "X-MYX-Access, Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (request.method !== "GET") {
      return json({ error: "このAPIはGETのみ対応しています。" }, 405, origin, env);
    }

    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return json({
        ok: true,
        configured: Boolean(env.X_BEARER_TOKEN && env.API_ACCESS_PIN && env.ALLOWED_USERNAMES && env.DAILY_LIMIT),
        mode: "restricted-test",
        postLimit: POST_LIMIT
      }, 200, origin, env);
    }
    if (url.pathname !== "/api/x/2026") {
      return json({ error: "Not found" }, 404, origin, env);
    }

    if (!env.X_BEARER_TOKEN || !env.API_ACCESS_PIN || !env.ALLOWED_USERNAMES || !env.DAILY_LIMIT) {
      return json({ error: "ユーザー名取得サーバーはまだ設定されていません。" }, 503, origin, env);
    }

    const suppliedPin = request.headers.get("X-MYX-Access") || "";
    if (suppliedPin.length < 8 || suppliedPin !== env.API_ACCESS_PIN) {
      return json({ error: "管理者から案内されたテストコードが正しくありません。" }, 401, origin, env);
    }

    const username = (url.searchParams.get("username") || "").replace(/^@/, "").trim();
    if (!/^[A-Za-z0-9_]{1,15}$/.test(username)) {
      return json({ error: "Xユーザー名は英数字と _ のみ、1〜15文字で入力してください。" }, 400, origin, env);
    }

    const allowed = new Set(
      String(env.ALLOWED_USERNAMES).split(",").map(v => v.trim().replace(/^@/, "").toLowerCase()).filter(Boolean)
    );
    if (!allowed.has(username.toLowerCase())) {
      return json({ error: "現在は管理者がテスト対象に設定したアカウントだけ取得できます。" }, 403, origin, env);
    }

    // The Durable Object stores only a daily request counter, never X content.
    // One request/day caps accidental API spend during the restricted prototype.
    try {
      const limiterId = env.DAILY_LIMIT.idFromName("myx2026-global-daily-test");
      const limiter = env.DAILY_LIMIT.get(limiterId);
      const limitResponse = await limiter.fetch("https://daily-limit/check", { method: "POST" });
      if (!limitResponse.ok) {
        return json({ error: "この試作環境の1日分の取得上限に達しました。明日また試してください。" }, 429, origin, env);
      }
    } catch {
      return json({ error: "安全確認用の利用上限機能が応答しません。管理者に連絡してください。" }, 503, origin, env);
    }

    try {
      const profileUrl = new URL(`https://api.x.com/2/users/by/username/${encodeURIComponent(username)}`);
      profileUrl.searchParams.set("user.fields", "created_at,description,profile_image_url,public_metrics,protected");
      const profileResponse = await xGet(profileUrl, env.X_BEARER_TOKEN);
      const user = profileResponse.data;
      if (!user) {
        return json({ error: "そのユーザー名のアカウントが見つかりませんでした。" }, 404, origin, env);
      }
      if (user.protected) {
        return json({ error: "このアカウントは鍵付きです。本人の公式アーカイブZIPを使ってください。" }, 403, origin, env);
      }

      const endTime = new Date().toISOString();
      const posts = [];
      let nextToken = null;
      let pages = 0;

      while (posts.length < POST_LIMIT && pages < 10) {
        const timelineUrl = new URL(`https://api.x.com/2/users/${encodeURIComponent(user.id)}/tweets`);
        timelineUrl.searchParams.set("max_results", String(Math.min(100, POST_LIMIT - posts.length)));
        timelineUrl.searchParams.set("start_time", YEAR_START);
        timelineUrl.searchParams.set("end_time", endTime);
        timelineUrl.searchParams.set("exclude", "retweets");
        timelineUrl.searchParams.set("tweet.fields", "created_at,public_metrics,entities,attachments,text");
        timelineUrl.searchParams.set("expansions", "entities.mentions.username,in_reply_to_user_id,attachments.media_keys");
        timelineUrl.searchParams.set("media.fields", "media_key,type");
        if (nextToken) timelineUrl.searchParams.set("pagination_token", nextToken);

        const page = await xGet(timelineUrl, env.X_BEARER_TOKEN);
        const mediaByKey = new Map((page.includes?.media || []).map(media => [media.media_key, media.type]));
        for (const post of page.data || []) {
          const keys = post.attachments?.media_keys || [];
          posts.push({
            id: post.id,
            text: post.text || "",
            created_at: post.created_at,
            public_metrics: post.public_metrics || {},
            entities: post.entities || {},
            in_reply_to_user_id: post.in_reply_to_user_id || null,
            media_types: keys.map(key => mediaByKey.get(key)).filter(Boolean)
          });
          if (posts.length >= POST_LIMIT) break;
        }

        pages += 1;
        nextToken = page.meta?.next_token || null;
        if (!nextToken || !(page.data || []).length) break;
      }

      const hasMore = Boolean(nextToken) && posts.length >= POST_LIMIT;
      const estimatedMaxUsd = USER_UNIT_USD + posts.length * POST_UNIT_USD;
      return json({
        ok: true,
        year: 2026,
        user: {
          id: user.id,
          name: user.name || "",
          username: user.username || username,
          profile_image_url: user.profile_image_url || "",
          followers_count: user.public_metrics?.followers_count ?? null
        },
        posts,
        fetched: posts.length,
        hasMore,
        pages,
        postLimit: POST_LIMIT,
        estimatedReadCostUsd: Number(estimatedMaxUsd.toFixed(3)),
        note: "X APIから取得した公開投稿です。いいね・リポスト・返信数は取得時点の公開値です。"
      }, 200, origin, env);
    } catch (error) {
      return json({
        error: error.message || "投稿を取得できませんでした。",
        status: Number(error.status || 0)
      }, Number(error.status) >= 400 && Number(error.status) < 500 ? error.status : 502, origin, env);
    }
  }
};

export class DailyLimit {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const today = new Date().toISOString().slice(0, 10);
      const stored = await this.ctx.storage.get("daily-counter");
      const current = stored && stored.day === today ? stored : { day: today, used: 0 };
      if (current.used >= 1) {
        return new Response("daily limit reached", { status: 429 });
      }
      await this.ctx.storage.put("daily-counter", { day: today, used: current.used + 1 });
      return new Response("ok", { status: 200 });
    });
  }
}
