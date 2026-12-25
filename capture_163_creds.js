/**
 * 抓取 music.163.com 请求中的 Cookie、MConfigInfo、UserAgent
 * 适配 Loon http-request 脚本
 */
(() => {
  const req = typeof $request !== "undefined" ? $request : null;
  if (!req) {
    $done({});
    return;
  }

  const headers = req.headers || {};
  const url = req.url || "";
  const body = typeof req.body === "string" ? req.body : "";

  const getHeaderCI = (obj, targetKey) => {
    const lower = targetKey.toLowerCase();
    for (const k of Object.keys(obj)) {
      if (k.toLowerCase() === lower) return obj[k];
    }
    return "";
  };

  const extractParam = (text, keys) => {
    if (!text) return "";
    for (const key of keys) {
      const qMatch = text.match(new RegExp("(?:^|[?&#])" + key + "=([^&#]+)", "i"));
      if (qMatch && qMatch[1]) {
        try {
          return decodeURIComponent(qMatch[1]);
        } catch (_) {
          return qMatch[1];
        }
      }
      const jMatch = text.match(new RegExp('"' + key + '"\\s*:\\s*"([^"]*)"', "i"));
      if (jMatch && typeof jMatch[1] === "string") {
        return jMatch[1];
      }
    }
    return "";
  };

  const cookie = getHeaderCI(headers, "cookie");
  const userAgent = getHeaderCI(headers, "user-agent");
  // 网易云实际发送的请求头是 mconfig-info（带连字符），优先按它读取
  const mConfigInfo =
    getHeaderCI(headers, "mconfig-info") ||
    getHeaderCI(headers, "MConfigInfo") ||
    extractParam(url, ["MConfigInfo", "mconfiginfo", "mconfig-info"]) ||
    extractParam(body, ["MConfigInfo", "mconfiginfo", "mconfig-info"]);

  if (cookie || mConfigInfo) {
    const payload = {
      updatedAt: new Date().toISOString(),
      url,
      Cookie: cookie || "",
      MConfigInfo: mConfigInfo || "",
      UserAgent: userAgent || ""
    };

    if (typeof $persistentStore !== "undefined") {
      $persistentStore.write(JSON.stringify(payload, null, 2), "NCM_CAPTURED_CREDS");
    }

    const lastCookie = typeof $persistentStore !== "undefined"
      ? $persistentStore.read("NCM_LAST_COOKIE")
      : "";

    if (cookie && cookie !== lastCookie) {
      if (typeof $persistentStore !== "undefined") {
        $persistentStore.write(cookie, "NCM_LAST_COOKIE");
      }

      const title = "网易云凭证已捕获";
      const subtitle = `MConfigInfo: ${mConfigInfo ? "已获取" : "未在明文/Header中找到"}`;
      const content = [
        `UA: ${userAgent ? userAgent.slice(0, 48) + "..." : "无"}`,
        `Cookie: ${cookie.slice(0, 48)}...`,
        mConfigInfo ? `MConfigInfo: ${mConfigInfo.slice(0, 48)}...` : ""
      ].filter(Boolean).join("\n");

      if (typeof $notification !== "undefined") {
        $notification.post(title, subtitle, content);
      }
    }
  }

  $done({});
})();