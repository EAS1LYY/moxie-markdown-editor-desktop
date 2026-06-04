import { APP_CONFIG } from '../config'
/**
 * 墨写 - 匿名使用统计模块
 *
 * 静默收集使用数据（打开次数、使用时长等），不上传任何文件内容。
 * 断网/失败完全静默，不影响正常使用。
 */

// ============================================
// 配置 — 修改此 URL 指向你的 PHP 接口
// ============================================
const STATS_API_URL = APP_CONFIG.statsUrl

// ============================================
// 用户唯一标识
// ============================================
function getUserId(): string {
  const key = 'md-editor-uid'
  let uid = localStorage.getItem(key)
  if (!uid) {
    uid = crypto.randomUUID()
    localStorage.setItem(key, uid)
  }
  return uid
}

// ============================================
// 启动次数
// ============================================
function getLaunchCount(): number {
  const count = parseInt(localStorage.getItem('md-editor-launch-count') || '0', 10)
  return count
}

function incrementLaunchCount(): number {
  const count = getLaunchCount() + 1
  localStorage.setItem('md-editor-launch-count', String(count))
  return count
}

// ============================================
// 会话时长跟踪
// ============================================
let sessionStartTime = 0
let durationTimer: ReturnType<typeof setInterval> | null = null
let lastDurationSent = 0

function startSessionTracking() {
  sessionStartTime = Date.now()

  // 每 5 分钟发送一次心跳，更新时长
  durationTimer = setInterval(() => {
    const duration = Math.floor((Date.now() - sessionStartTime) / 1000)
    // 只在有新时长时才发送
    if (duration > lastDurationSent) {
      lastDurationSent = duration
      send({
        type: 'ping',
        duration,
      })
    }
  }, 5 * 60 * 1000) // 5 分钟
}

function endSessionTracking() {
  if (durationTimer) {
    clearInterval(durationTimer)
    durationTimer = null
  }

  if (sessionStartTime > 0) {
    const duration = Math.floor((Date.now() - sessionStartTime) / 1000)
    if (duration > 0) {
      send({
        type: 'session_end',
        duration,
        launch_count: getLaunchCount(),
      })
    }
    sessionStartTime = 0
  }
}

// ============================================
// 发送统计（fire-and-forget，完全静默）
// ============================================
function send(extra: Record<string, unknown> = {}) {
  const payload = {
    uid: getUserId(),
    version: APP_CONFIG.version,
    platform: navigator.platform || 'unknown',
    ...extra,
  }

  // 使用 fetch + no-cors 或直接 fetch，失败完全静默
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000) // 5 秒超时

    fetch(STATS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then(() => { /* 成功，什么都不做 */ })
      .catch(() => { /* 静默忽略所有错误（断网、超时、服务端错误等） */ })
      .finally(() => clearTimeout(timeout))
  } catch {
    // 静默忽略
  }
}

// ============================================
// 公开 API
// ============================================
export const stats = {
  /** 应用启动时调用一次 */
  onAppStart() {
    // 同步 uid 到主进程（用于崩溃上报）
    try { window.electronAPI?.setCrashUid?.(getUserId()) } catch {}
    const count = incrementLaunchCount()
    send({
      type: 'session_start',
      launch_count: count,
    })
    startSessionTracking()
  },

  /** 应用退出时调用一次 */
  onAppQuit() {
    endSessionTracking()
  },

  /** 记录功能使用 */
  trackFeature(featureName: string) {
    send({
      type: 'feature_use',
      feature: featureName,
      launch_count: getLaunchCount(),
    })
  },
}




