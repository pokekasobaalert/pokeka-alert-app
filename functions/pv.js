// PV計測エンドポイント（Pages Functions）
// 集計のみを既存KVバインディング CLICKS に記録する。
// IP・Cookie・個人識別子・完全なreferrer URLは保存しない。
// キー: pv:total / pv:day:<JST日付> / pv:day:<JST日付>:<path> / pv:ref:<JST日付>:<カテゴリ>
// KVのread-modify-writeのため同時アクセス時は近似値になる。
// 計測開始: 2026-12-17

const KNOWN_PATHS = new Set([
  "index", "mypage", "box", "limited", "checker", "events", "links",
  "column", "column-001", "column-002", "column-003", "column-004",
  "alert", "about", "contact", "disclaimer", "privacy",
]);
const REF_CATEGORIES = new Set(["search", "social", "direct", "other"]);
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|preview|monitor|uptime|curl|wget|python-requests|go-http/i;

function normalizePath(raw) {
  if (typeof raw !== "string") return "other";
  let p = raw.split("?")[0].split("#")[0].toLowerCase();
  if (p === "/" || p === "") return "index";
  p = p.replace(/^\//, "").replace(/\.html$/, "").replace(/\/$/, "");
  if (p === "") return "index";
  return KNOWN_PATHS.has(p) ? p : "other";
}

async function increment(kv, key) {
  const cur = parseInt((await kv.get(key)) || "0", 10);
  await kv.put(key, String((isNaN(cur) ? 0 : cur) + 1));
}

export async function onRequestPost(context) {
  const ua = context.request.headers.get("user-agent") || "";
  if (BOT_UA.test(ua)) return new Response(null, { status: 204 });

  let payload = {};
  try { payload = await context.request.json(); } catch (e) { payload = {}; }
  const path = normalizePath(payload.path);
  const ref = REF_CATEGORIES.has(payload.ref) ? payload.ref : "other";

  const kv = context.env.CLICKS;
  if (kv) {
    const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const day = jst.toISOString().slice(0, 10);
    const keys = [
      "pv:total",
      "pv:day:" + day,
      "pv:day:" + day + ":" + path,
      "pv:ref:" + day + ":" + ref,
    ];
    context.waitUntil(Promise.all(keys.map((k) => increment(kv, k))).catch(() => {}));
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
