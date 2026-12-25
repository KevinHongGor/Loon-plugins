// 网易云音乐净化修复适配层
// 原净化脚本（Keywos wyres，2025-02-19）判断开关用的是 ==1 / !=1，
// 而 Loon 插件开关传进来可能是布尔 true 或字符串 "true"，
// "true" == 1 为 false，导致插件里启用的隐藏开关全部不生效。
// 本文件加载原脚本前，先把 $argument 里的开关值统一转成 1/0；
// 另外网易云新版顶部导航走 link/home/framework/top/tab 新接口，
// 原脚本没有这个分支，这里把请求路径映射到旧的 framework/tab 分支处理。

var NCM_UPSTREAM_URL = "https://raw.githubusercontent.com/kangjifanGithub/iOS_proxy/main/Loon/sooyaabo/Script/NeteaseMusic/NeteaseMusicAds.js";
var NCM_CACHE_KEY = "netease_ads_loon_upstream_cache_v1";
var NCM_CACHE_TIME_KEY = "netease_ads_loon_upstream_cache_time_v1";
var NCM_CACHE_TTL = 12 * 60 * 60 * 1000;

function ncmNormalizeArgument() {
  try {
    var arg = typeof $argument !== "undefined" ? $argument : null;
    if (!arg) return;
    var obj = arg;
    if (typeof arg === "string") {
      try { obj = JSON.parse(arg); } catch (e) { return; }
    }
    if (!obj || typeof obj !== "object") return;
    var out = {};
    Object.keys(obj).forEach(function (k) {
      var v = obj[k];
      out[k] = (v === true || v === 1 || v === "1" || v === "true") ? 1 : 0;
    });
    $argument = JSON.stringify(out);
  } catch (e) {}
}

function ncmMapTopTab() {
  try {
    if (typeof $request !== "undefined" && $request && $request.url &&
        $request.url.indexOf("/link/home/framework/top/tab") !== -1) {
      $request.url = $request.url.replace("/link/home/framework/top/tab", "/link/home/framework/tab");
    }
  } catch (e) {}
}

function ncmRun(code) {
  ncmNormalizeArgument();
  ncmMapTopTab();
  try {
    eval(code);
  } catch (e) {
    console.log("[网易云净化修复版] 原脚本执行异常：" + (e && e.message ? e.message : e));
    $done({});
  }
}

function ncmLoad() {
  var cached = null;
  var cachedAt = 0;
  try {
    cached = $persistentStore.read(NCM_CACHE_KEY);
    cachedAt = Number($persistentStore.read(NCM_CACHE_TIME_KEY) || 0);
  } catch (e) {}

  if (cached && Date.now() - cachedAt < NCM_CACHE_TTL) {
    ncmRun(cached);
    return;
  }

  $httpClient.get({
    url: NCM_UPSTREAM_URL,
    timeout: 15000,
    "auto-cookie": false
  }, function (error, response, data) {
    if (!error && typeof data === "string" && data.indexOf("framework/tab") !== -1) {
      try {
        $persistentStore.write(data, NCM_CACHE_KEY);
        $persistentStore.write(String(Date.now()), NCM_CACHE_TIME_KEY);
      } catch (e) {}
      ncmRun(data);
    } else if (cached) {
      ncmRun(cached);
    } else {
      console.log("[网易云净化修复版] 原脚本下载失败：" + String(error || (response && response.status)));
      $done({});
    }
  });
}

ncmLoad();
