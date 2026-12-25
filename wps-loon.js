// WPS 签到修复适配层
// 原脚本作者 MaYIHEI（仓库 MaYIHEI/paperclip），本身已适配 Loon，
// 但每日签到把 user_id 以字符串加密发送，WPS 服务端要求 int64，
// 返回 "json: cannot unmarshal string into Go struct field
// DecryptedParams.user_id of type int64"，导致签到每天失败。
// 本文件加载原作者最新脚本，运行时把 user_id 转成数字再执行，
// 这样原作者更新后这边自动跟上；作者修好后此补丁也无副作用。
// 原脚本地址：https://raw.githubusercontent.com/MaYIHEI/paperclip/refs/heads/main/app/wps/wps.js

var WPS_UPSTREAM_URL = "https://raw.githubusercontent.com/MaYIHEI/paperclip/refs/heads/main/app/wps/wps.js";
var WPS_CACHE_KEY = "wps_loon_upstream_cache_v1";
var WPS_CACHE_TIME_KEY = "wps_loon_upstream_cache_time_v1";
var WPS_CACHE_TTL = 12 * 60 * 60 * 1000; // 原脚本缓存 12 小时，避免每次运行都重新下载

function wpsPatch(code) {
  // { user_id: uid, platform: 32 } -> { user_id: Number(uid), platform: 32 }
  return code.replace(/user_id:\s*uid\b/g, "user_id: Number(uid)");
}

function wpsRun(code) {
  try {
    eval(wpsPatch(code));
  } catch (e) {
    console.log("[WPS签到修复版] 原脚本执行异常：" + (e && e.message ? e.message : e));
    $done({});
  }
}

function wpsLoad() {
  var cached = null;
  var cachedAt = 0;
  try {
    cached = $persistentStore.read(WPS_CACHE_KEY);
    cachedAt = Number($persistentStore.read(WPS_CACHE_TIME_KEY) || 0);
  } catch (e) {}

  if (cached && Date.now() - cachedAt < WPS_CACHE_TTL) {
    wpsRun(cached);
    return;
  }

  $httpClient.get({
    url: WPS_UPSTREAM_URL,
    timeout: 15000,
    "auto-cookie": false
  }, function (error, response, data) {
    if (!error && typeof data === "string" && data.indexOf("SCRIPT_VERSION") !== -1) {
      try {
        $persistentStore.write(data, WPS_CACHE_KEY);
        $persistentStore.write(String(Date.now()), WPS_CACHE_TIME_KEY);
      } catch (e) {}
      wpsRun(data);
    } else if (cached) {
      console.log("[WPS签到修复版] 原脚本下载失败，使用缓存版本：" + String(error || (response && response.status)));
      wpsRun(cached);
    } else {
      console.log("[WPS签到修复版] 原脚本下载失败：" + String(error || (response && response.status)));
      $notification.post("WPS", "脚本加载失败", "无法下载原脚本，请检查网络后在插件里手动运行一次");
      $done({});
    }
  });
}

wpsLoad();
