// PingMe签到+视频奖励 Loon 适配层
// 原脚本为 Quantumult X 版（作者 TG@ZenMoFiShi，仓库 ZenmoFeiShi/Qx），
// 使用了 QX 专有 API：$prefs / $notify / $task.fetch，Loon 里没有，
// 直接引用原脚本会在 Loon 里报错。本文件把这三个 API 映射到 Loon 的
// $persistentStore / $notification.post / $httpClient，再加载并执行原脚本，
// 这样原作者更新打卡逻辑后，这边会自动跟上。
// 原脚本地址：https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pingme.js

var XX_UPSTREAM_URL = "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pingme.js";
var XX_CACHE_KEY = "pingme_loon_upstream_cache_v1";
var XX_CACHE_TIME_KEY = "pingme_loon_upstream_cache_time_v1";
var XX_CACHE_TTL = 12 * 60 * 60 * 1000; // 原脚本缓存 12 小时，避免每个请求都重新下载

// QX: $prefs.valueForKey(key) / $prefs.setValueForKey(value, key)
var $prefs = {
  valueForKey: function (key) {
    var v = $persistentStore.read(key);
    return v === undefined || v === null ? null : v;
  },
  setValueForKey: function (value, key) {
    return $persistentStore.write(String(value), key);
  }
};

// QX: $notify(title, subtitle, body)
var $notify = function (title, subtitle, body) {
  $notification.post(String(title || ""), String(subtitle || ""), String(body || ""));
};

// QX: $task.fetch({url, method, headers, body}) -> Promise<{statusCode, headers, body}>
var $task = {
  fetch: function (opts) {
    return new Promise(function (resolve, reject) {
      var method = String((opts && opts.method) || "GET").toLowerCase();
      var fn = $httpClient[method] || $httpClient.get;
      fn.call($httpClient, {
        url: opts.url,
        timeout: 20000,
        headers: opts.headers || {},
        body: opts.body,
        "auto-cookie": false
      }, function (error, response, data) {
        if (error) {
          reject(new Error(String(error)));
        } else {
          resolve({
            statusCode: response && response.status,
            headers: (response && response.headers) || {},
            body: typeof data === "string" ? data : ""
          });
        }
      });
    });
  }
};

// Loon 不保证提供 clearTimeout，原脚本里有调用，缺失会让请求结果被丢弃
if (typeof clearTimeout !== "function") {
  var clearTimeout = function () {};
}

function xxLoonRun(code) {
  try {
    eval(code);
  } catch (e) {
    console.log("[PingMe签到+视频奖励 Loon] 原脚本执行异常：" + (e && e.message ? e.message : e));
    $done({});
  }
}

function xxLoonLoad() {
  var cached = null;
  var cachedAt = 0;
  try {
    cached = $persistentStore.read(XX_CACHE_KEY);
    cachedAt = Number($persistentStore.read(XX_CACHE_TIME_KEY) || 0);
  } catch (e) {}

  if (cached && Date.now() - cachedAt < XX_CACHE_TTL) {
    xxLoonRun(cached);
    return;
  }

  $httpClient.get({
    url: XX_UPSTREAM_URL,
    timeout: 15000,
    "auto-cookie": false
  }, function (error, response, data) {
    if (!error && typeof data === "string" && data.indexOf("pmTask") !== -1) {
      try {
        $persistentStore.write(data, XX_CACHE_KEY);
        $persistentStore.write(String(Date.now()), XX_CACHE_TIME_KEY);
      } catch (e) {}
      xxLoonRun(data);
    } else if (cached) {
      console.log("[PingMe签到+视频奖励 Loon] 原脚本下载失败，使用缓存版本：" + String(error || (response && response.status)));
      xxLoonRun(cached);
    } else {
      console.log("[PingMe签到+视频奖励 Loon] 原脚本下载失败：" + String(error || (response && response.status)));
      if (typeof $request === "undefined" || $request === null) {
        $notification.post("PingMe签到+视频奖励", "脚本加载失败", "无法下载原脚本，请检查网络后在插件里手动运行一次");
      }
      $done({});
    }
  });
}

xxLoonLoad();
