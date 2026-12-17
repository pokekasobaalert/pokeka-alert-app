// PV計測（集計のみ）: ページ表示を1回だけ /pv へ送る。
// IP・Cookie・個人識別子・完全なreferrer URLは送らない。流入元はカテゴリのみ。
(function () {
  try {
    if (window.__pvSent) return;
    window.__pvSent = true;
    var ref = "direct";
    try {
      if (document.referrer) {
        var host = new URL(document.referrer).hostname.toLowerCase();
        if (host === location.hostname) ref = "direct";
        else if (/(^|\.)(google|bing|yahoo|duckduckgo|baidu|ecosia)\./.test(host) || host.indexOf("search.") === 0) ref = "search";
        else if (/(^|\.)(x\.com|twitter\.com|instagram\.com|threads\.(net|com)|facebook\.com|youtube\.com|t\.co)$/.test(host)) ref = "social";
        else ref = "other";
      }
    } catch (e) { ref = "other"; }
    var body = JSON.stringify({ path: location.pathname, ref: ref });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/pv", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/pv", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }).catch(function () {});
    }
  } catch (e) {}
})();
