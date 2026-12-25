/**
 * 查看已抓取的网易云凭证（在 Loon 里手动运行）
 * 完整数据由 $persistentStore 的 NCM_CAPTURED_CREDS 键提供
 */
(() => {
  const raw = $persistentStore.read("NCM_CAPTURED_CREDS");
  if (!raw) {
    $notification.post(
      "网易云凭证",
      "还没有抓到",
      "先启用「网易云请求凭证抓取」，再打开网易云音乐触发请求"
    );
    $done({});
    return;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    $notification.post("网易云凭证", "存储内容解析失败", String(e));
    $done({});
    return;
  }

  // 完整数据同时输出到 Loon 脚本日志
  console.log("NCM_CAPTURED_CREDS: " + raw);

  const cookie = data.Cookie || "";
  const mconfig = data.MConfigInfo || "";
  const userAgent = data.UserAgent || "";
  const time = data.updatedAt || "";

  $notification.post(
    "网易云 Cookie",
    "抓取时间：" + time,
    cookie ? "点通知复制完整 Cookie（" + cookie.length + " 字）" : "没有抓到 Cookie",
    { clipboard: cookie }
  );
  $notification.post(
    "网易云 MConfigInfo",
    "点通知复制完整 MConfigInfo",
    mconfig ? "长度 " + mconfig.length : "没抓到（需要请求头 mconfig-info）",
    { clipboard: mconfig }
  );
  $notification.post(
    "网易云 UserAgent",
    "点通知复制完整 UserAgent",
    userAgent || "没有 UserAgent",
    { clipboard: userAgent }
  );

  $done({});
})();