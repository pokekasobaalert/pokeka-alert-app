// おすすめリンクのクリック計測用リダイレクト（Pages Functions）
// /go/<slug> へアクセス → KV（CLICKS バインディングがある場合）にクリックを記録 →
// data.json の元のアフィリエイトURL（A8経由・楽天）へ 302 リダイレクトする。
// A8 の URL 自体は一切改変しないため、A8 側の成果計測には影響しない。
// 計測開始: 2026-12-10（1週間の試験運用: 2026-12-10〜12-17）
// KV のキーは total:<slug>（累計）と day:<JST日付>:<slug>（日別）。
// CLICKS バインディングが未設定の間は、記録なしでリダイレクトだけを行う。

const FALLBACK_TARGETS = {
  "eyesrail": "https://rpx.a8.net/svt/ejp?a8mat=4BILSR+6PQ0DU+2HOM+BWGDT&rakuten=y&a8ejpredirect=https%3A%2F%2Fhb.afl.rakuten.co.jp%2Fhgc%2Fg00urtz4.2bo1164d.g00urtz4.2bo12a65%2Fa26120895328_4BILSR_6PQ0DU_2HOM_BWGDT%3Fpc%3Dhttps%253A%252F%252Fitem.rakuten.co.jp%252Feyesrail-r%252Fcj%252F%26m%3Dhttp%253A%252F%252Fm.rakuten.co.jp%252Feyesrail-r%252Fi%252F10000063%252F%26rafcid%3Dwsc_i_is_a9f492a7-8ef9-40e2-ab89-4bc43a1ee283",
  "ohstore": "https://rpx.a8.net/svt/ejp?a8mat=4BILSR+6PQ0DU+2HOM+BWGDT&rakuten=y&a8ejpredirect=https%3A%2F%2Fhb.afl.rakuten.co.jp%2Fhgc%2Fg00t9364.2bo11b35.g00t9364.2bo12671%2Fa26120895328_4BILSR_6PQ0DU_2HOM_BWGDT%3Fpc%3Dhttps%253A%252F%252Fitem.rakuten.co.jp%252Fohstore%252F2brf5f4j4j%252F%26m%3Dhttp%253A%252F%252Fm.rakuten.co.jp%252Fohstore%252Fi%252F10687607%252F%26rafcid%3Dwsc_i_is_a9f492a7-8ef9-40e2-ab89-4bc43a1ee283",
  "kotakasi": "https://rpx.a8.net/svt/ejp?a8mat=4BILSR+6PQ0DU+2HOM+BWGDT&rakuten=y&a8ejpredirect=https%3A%2F%2Fhb.afl.rakuten.co.jp%2Fhgc%2Fg00u2d04.2bo11d43.g00u2d04.2bo12757%2Fa26120895328_4BILSR_6PQ0DU_2HOM_BWGDT%3Fpc%3Dhttps%253A%252F%252Fitem.rakuten.co.jp%252Fkotakasi0217%252Fcard_box%252F%26m%3Dhttp%253A%252F%252Fm.rakuten.co.jp%252Fkotakasi0217%252Fi%252F10001295%252F%26rafcid%3Dwsc_i_is_a9f492a7-8ef9-40e2-ab89-4bc43a1ee283",
  "toyger": "https://rpx.a8.net/svt/ejp?a8mat=4BILSR+6PQ0DU+2HOM+BWGDT&rakuten=y&a8ejpredirect=https%3A%2F%2Fhb.afl.rakuten.co.jp%2Fhgc%2Fg00tu634.2bo11918.g00tu634.2bo12c0f%2Fa26120895328_4BILSR_6PQ0DU_2HOM_BWGDT%3Fpc%3Dhttps%253A%252F%252Fitem.rakuten.co.jp%252Ftoyger%252F4580645821032cp%252F%26m%3Dhttp%253A%252F%252Fm.rakuten.co.jp%252Ftoyger%252Fi%252F10000099%252F%26rafcid%3Dwsc_i_is_a9f492a7-8ef9-40e2-ab89-4bc43a1ee283"
};

async function resolveTarget(context, slug) {
  try {
    const res = await context.env.ASSETS.fetch(new URL('/data/data.json', context.request.url));
    if (res.ok) {
      const data = await res.json();
      const hit = (data.affiliate_links || []).find((l) => l.slug === slug);
      if (hit && hit.url) return hit.url;
    }
  } catch (e) {
    // data.json が読めない場合はフォールバック表を使う
  }
  return FALLBACK_TARGETS[slug] || null;
}

async function recordClick(context, slug) {
  const kv = context.env.CLICKS;
  if (!kv) return;
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const day = jst.toISOString().slice(0, 10);
  const keys = ['total:' + slug, 'day:' + day + ':' + slug];
  for (const key of keys) {
    const cur = parseInt((await kv.get(key)) || '0', 10);
    await kv.put(key, String((isNaN(cur) ? 0 : cur) + 1));
  }
}

export async function onRequest(context) {
  const slug = context.params.id;
  const target = await resolveTarget(context, slug);
  if (!target) {
    return new Response('Not found', { status: 404 });
  }
  context.waitUntil(recordClick(context, slug).catch(() => {}));
  return new Response(null, {
    status: 302,
    headers: { Location: target, 'Cache-Control': 'no-store' },
  });
}
