// 魔法學院雲端同步設定（對齊 魔法學院D1同步規格.md §1）
// 預設為空字串 '' ＝ 100% 純本機模式（零網路請求、零報錯、離線暢玩）
// 等後端部署好 Cloudflare Worker 後，只要把下方改成：
//   export const API_BASE = 'https://magic-academy-api.<你的帳號>.workers.dev';
// 即可無縫啟用跨裝置護照碼登入、批次存檔同步與題庫增量更新！

export const API_BASE = 'https://magic-academy-api.jeatpei.workers.dev';

export const SYNC_LIMITS = {
  maxFailuresBeforeDegrade: 3,
  maxSaveBytes: 256 * 1024,
  maxLogsPerBatch: 50,
  requestTimeoutMs: 7000
};
