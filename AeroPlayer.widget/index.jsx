import { css, run } from 'uebersicht'

const NP = '/opt/homebrew/bin/nowplaying-cli'

// ─────────────────────────────────────────────
//  可调参数
// ─────────────────────────────────────────────
const DEFAULT_SCALE = 0.8
const MIN_SCALE = 0.45
const MAX_SCALE = 1.6
const MARGIN = 54
const TOP = 372
const PANEL_W = 320
const PANEL_H = 442
const POS_KEY = 'aeroPlayerPosition'
const SCALE_KEY = 'aeroPlayerScale'

const SOURCE_NAMES = {
  'com.bilibili.bilibiliPC': '哔哩哔哩',
  'com.apple.Music': 'Apple Music',
  'com.spotify.client': 'Spotify',
  'com.netease.163music': '网易云音乐',
  'com.tencent.QQMusic': 'QQ音乐',
  'com.google.Chrome': 'Chrome',
  'com.apple.Safari': 'Safari',
  'com.microsoft.edgemac': 'Edge',
}

// ── 状态 ───────────────────────────────────────
let lastArt = ''
let lastKey = null
let lastMedia = {}
let emptyCount = 0
let posBase = 0
let posAt = Date.now()
let lastServer = -1
let lastRate = 0
let dispatchRef = null
let hintUntil = 0
let refreshTimer = null
let saveTimer = null

const readNumber = (key) => {
  try {
    const v = parseFloat(localStorage.getItem(key))
    return Number.isFinite(v) ? v : null
  } catch (e) {
    return null
  }
}

const readPosition = () => {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY))
    if (p && typeof p.x === 'number' && typeof p.y === 'number') return p
  } catch (e) {}
  return null
}

const CLOCK_POS_KEY = 'aeroClockPosition'
const CLOCK_SCALE_KEY = 'aeroClockScale'
const CLOCK_W = 360
const CLOCK_H = 460

const defaultPosition = () => {
  const pw = PANEL_W * DEFAULT_SCALE
  try {
    const cp = JSON.parse(localStorage.getItem(CLOCK_POS_KEY))
    const cs = parseFloat(localStorage.getItem(CLOCK_SCALE_KEY)) || 1
    if (cp && typeof cp.x === 'number' && typeof cp.y === 'number') {
      return {
        x: Math.min(
          Math.max(cp.x + CLOCK_W * cs - pw, 8),
          Math.max(8, window.innerWidth - pw - 8)
        ),
        y: Math.max(8, cp.y + CLOCK_H * cs + 20),
      }
    }
  } catch (e) {}
  return {
    x: Math.max(8, window.innerWidth - pw - MARGIN),
    y: TOP,
  }
}

let position = readPosition() || defaultPosition()
let scale = Math.min(Math.max(readNumber(SCALE_KEY) || DEFAULT_SCALE, MIN_SCALE), MAX_SCALE)

const clampPosition = (p) => ({
  x: Math.min(Math.max(p.x, 8), Math.max(8, window.innerWidth - PANEL_W * scale - 8)),
  y: Math.min(Math.max(p.y, 8), Math.max(8, window.innerHeight - PANEL_H * scale - 8)),
})

const clampScale = (s) => {
  const maxW = (window.innerWidth - 16) / PANEL_W
  const maxH = (window.innerHeight - 16) / PANEL_H
  const max = Math.max(MIN_SCALE, Math.min(MAX_SCALE, maxW, maxH))
  return Math.min(Math.max(s, MIN_SCALE), max)
}

scale = clampScale(scale)
position = clampPosition(position)

const refresh = () => {
  if (dispatchRef) dispatchRef({ output: JSON.stringify(lastMedia) })
}

const scheduleRefresh = () => {
  hintUntil = Date.now() + 1100
  if (refreshTimer) return
  refreshTimer = setTimeout(() => {
    refreshTimer = null
    refresh()
  }, 120)
}

const save = () => {
  try {
    localStorage.setItem(POS_KEY, JSON.stringify(position))
    localStorage.setItem(SCALE_KEY, String(scale))
  } catch (e) {}
}

const scheduleSave = () => {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    save()
  }, 250)
}

const setScale = (next) => {
  scale = clampScale(next)
  position = clampPosition(position)
  const el = document.querySelector('.ipod-wrap')
  if (el) {
    el.style.transform = `scale(${scale})`
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
  }
  scheduleSave()
  scheduleRefresh()
}

// ── 拖拽移动 ───────────────────────────────────
let drag = null

const onDragMove = (e) => {
  if (!drag) return
  position = clampPosition({
    x: drag.x + (e.clientX - drag.startX),
    y: drag.y + (e.clientY - drag.startY),
  })
  const el = document.querySelector('.ipod-wrap')
  if (el) {
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
  }
  drag.moved = true
}

const endDrag = () => {
  if (drag && drag.moved) save()
  drag = null
  window.removeEventListener('mousemove', onDragMove)
  window.removeEventListener('mouseup', endDrag)
}

const startDrag = (e) => {
  if (e.button !== 0) return
  drag = {
    startX: e.clientX,
    startY: e.clientY,
    x: position.x,
    y: position.y,
    moved: false,
  }
  window.addEventListener('mousemove', onDragMove)
  window.addEventListener('mouseup', endDrag)
  e.preventDefault()
}

// ── 缩放 ───────────────────────────────────────
let resizing = null

const onResizeMove = (e) => {
  if (!resizing) return
  setScale((e.clientX - resizing.anchorX) / PANEL_W)
}

const endResize = () => {
  resizing = null
  save()
  refresh()
  window.removeEventListener('mousemove', onResizeMove)
  window.removeEventListener('mouseup', endResize)
}

const startResize = (e) => {
  if (e.button !== 0) return
  e.stopPropagation()
  e.preventDefault()
  resizing = { anchorX: position.x }
  window.addEventListener('mousemove', onResizeMove)
  window.addEventListener('mouseup', endResize)
}

const onWheel = (e) => {
  if (!e.deltaY) return
  setScale(scale + (e.deltaY < 0 ? 0.06 : -0.06))
}

const resetAll = (e) => {
  e.preventDefault()
  scale = clampScale(DEFAULT_SCALE)
  position = clampPosition(defaultPosition())
  const el = document.querySelector('.ipod-wrap')
  if (el) {
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
    el.style.transform = `scale(${scale})`
  }
  save()
  refresh()
}

// ── 播放数据 ───────────────────────────────────
const parseRaw = (raw) => {
  if (!raw) return null
  try {
    const d = JSON.parse(raw)
    const g = (k, def) => {
      const v = d['kMRMediaRemoteNowPlayingInfo' + k]
      return v === undefined || v === null || v === '' ? def : v
    }
    const title = g('Title', '')
    if (!title) return null
    return {
      title,
      artist: g('Artist', ''),
      album: g('Album', ''),
      client: g('ClientBundleIdentifier', ''),
      duration: Number(g('Duration', 0)) || 0,
      elapsed: Number(g('ElapsedTime', 0)) || 0,
      rate: Number(g('PlaybackRate', 0)) || 0,
    }
  } catch (e) {
    return null
  }
}

const fetchArt = () => {
  return run(`${NP} get artworkData`)
    .then((artData) => {
      const b64 = (artData || '').trim()
      if (!b64 || b64 === 'null') {
        lastArt = ''
        return null
      }
      return run(`${NP} get artworkMimeType`)
        .then((mimeOut) => {
          const mime = (mimeOut || '').trim()
          lastArt = `data:${mime && mime !== 'null' ? mime : 'image/jpeg'};base64,${b64}`
        })
        .catch(() => {
          lastArt = `data:image/jpeg;base64,${b64}`
        })
    })
    .catch(() => {
      lastArt = ''
    })
}

const handleEmpty = () => {
  emptyCount += 1
  if (emptyCount >= 4) {
    lastMedia = {}
    lastKey = null
    lastArt = ''
    dispatchRef && dispatchRef({ output: '{}' })
  } else if (lastMedia && lastMedia.title) {
    // 偶发空数据：保留上一次的显示，避免闪烁
    dispatchRef && dispatchRef({ output: JSON.stringify(lastMedia) })
  }
}

const fetchAndDispatch = () => {
  return run(`${NP} get-raw`)
    .then((raw) => {
      const media = parseRaw(raw)
      if (!media) {
        handleEmpty()
        return
      }
      emptyCount = 0
      lastMedia = media
      const key = `${media.title}|${media.artist}|${media.album}|${media.client}`
      const now = Date.now()
      const serverElapsed = media.elapsed || 0
      const changed = lastServer < 0 || Math.abs(serverElapsed - lastServer) > 0.05
      if (key !== lastKey) {
        posBase = serverElapsed
        posAt = now
      } else if (media.rate <= 0 && lastRate > 0) {
        // 刚刚暂停：冻结在本地插值到的位置
        posBase = changed ? serverElapsed : posBase + (now - posAt) / 1000
        posAt = now
      } else if (media.rate > 0 && lastRate <= 0) {
        // 刚刚恢复播放：从现在重新计时
        if (changed) posBase = serverElapsed
        posAt = now
      } else if (changed) {
        // 服务器上报了新的进度（正常播放或拖动进度条）
        posBase = serverElapsed
        posAt = now
      }
      lastServer = serverElapsed
      lastRate = media.rate
      if (key !== lastKey) {
        lastKey = key
        return fetchArt().then(() => {
          dispatchRef && dispatchRef({ output: JSON.stringify(media) })
        })
      }
      dispatchRef && dispatchRef({ output: JSON.stringify(media) })
    })
    .catch(() => {
      handleEmpty()
    })
}

export const refreshFrequency = false

export const init = (dispatch) => {
  dispatchRef = dispatch
  if (window.__aeroPlayerTimers) {
    window.__aeroPlayerTimers.forEach((t) => clearInterval(t))
  }
  fetchAndDispatch()
  const t1 = setInterval(fetchAndDispatch, 2000)
  const t2 = setInterval(() => {
    if (lastMedia && lastMedia.title && lastMedia.rate > 0) refresh()
  }, 500)
  window.__aeroPlayerTimers = [t1, t2]
}

const doAction = (action) => (e) => {
  e.stopPropagation()
  if (action === 'refresh') {
    fetchAndDispatch()
    return
  }
  run(`${NP} ${action}`)
    .then(() => setTimeout(fetchAndDispatch, 150))
    .catch(() => {})
}

const stopDrag = (e) => e.stopPropagation()

const fmt = (secs) => {
  let s = Math.max(0, Math.floor(secs || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  return `${m}:${String(r).padStart(2, '0')}`
}

const PlayIcon = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M8 5l12 7-12 7z" />
  </svg>
)

const PauseIcon = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
  </svg>
)

const PrevIcon = ({ size = 13 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M6 6h2.5v12H6zM20 6l-10 6 10 6z" />
  </svg>
)

const NextIcon = ({ size = 13 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M15.5 6H18v12h-2.5zM4 6l10 6-10 6z" />
  </svg>
)

export const render = ({ output }) => {
  let data = {}
  try {
    data = JSON.parse(output) || {}
  } catch (e) {}

  const title = data.title || ''
  const playing = (data.rate || 0) > 0
  const duration = data.duration || 0
  let elapsed = title && playing ? posBase + (Date.now() - posAt) / 1000 : title ? posBase : 0
  if (duration > 0) elapsed = Math.min(elapsed, duration)
  const pct = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 0
  const source =
    SOURCE_NAMES[data.client] ||
    (data.client ? data.client.split('.').pop() : '')

  return (
    <div
      className="ipod-wrap"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: `scale(${scale})`,
      }}
      onMouseDown={startDrag}
      onWheel={onWheel}
      onContextMenu={resetAll}
    >
      <div className="ipod">
        <div className="body">
          <div className={'scale-badge' + (Date.now() < hintUntil ? ' show' : '')}>
            {Math.round(scale * 100)}%
          </div>

          <div className="screen">
            <div className="screen-bar">
              <span>NOW PLAYING</span>
              <span className="src">{source}</span>
            </div>

            <div className="screen-body">
              <div className="cover">
                {lastArt ? (
                  <img src={lastArt} alt="" draggable={false} />
                ) : (
                  <div className="cover-note">♫</div>
                )}
              </div>
              <div className="info">
                <div className="title">{title || '未在播放'}</div>
                <div className="artist">
                  {title ? data.artist || '未知艺人' : '打开音乐播放器'}
                </div>
                {data.album ? <div className="album">{data.album}</div> : null}
              </div>
            </div>

            <div className="screen-progress">
              <div className="bar">
                <div className="fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="times">
                <span>{fmt(elapsed)}</span>
                <span>{fmt(duration)}</span>
              </div>
            </div>
          </div>

          <div className="wheel">
            <div className="zone top" onMouseDown={stopDrag} onClick={doAction('refresh')}>
              <span className="menu-label">MENU</span>
            </div>
            <div className="zone left" onMouseDown={stopDrag} onClick={doAction('previous')}>
              <PrevIcon />
            </div>
            <div className="zone right" onMouseDown={stopDrag} onClick={doAction('next')}>
              <NextIcon />
            </div>
            <div
              className="zone bottom"
              onMouseDown={stopDrag}
              onClick={doAction('togglePlayPause')}
            >
              {playing ? <PauseIcon size={12} /> : <PlayIcon size={12} />}
            </div>
            <div
              className="center-btn"
              onMouseDown={stopDrag}
              onClick={doAction('togglePlayPause')}
            >
              {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
            </div>
          </div>

          <div className="resize-handle" onMouseDown={startResize}>
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    </div>
  )
}

export const className = css`
  width: 320px;
  font-family: 'Avenir Next', 'Helvetica Neue', 'PingFang SC', sans-serif;
  -webkit-font-smoothing: antialiased;
  user-select: none;

  .ipod-wrap {
    position: fixed;
    transform-origin: top left;
    cursor: grab;
  }

  .ipod {
    box-sizing: border-box;
    width: 320px;
    padding: 2px;
    border-radius: 46px;
    background: linear-gradient(145deg, #ffffff 0%, #cfd6dc 30%, #f6f8fa 55%, #b9c1c8 85%, #eef1f4 100%);
    box-shadow:
      0 30px 60px rgba(10, 30, 50, 0.35),
      0 6px 16px rgba(10, 30, 50, 0.18);
  }

  .body {
    position: relative;
    box-sizing: border-box;
    border-radius: 44px;
    padding: 20px 18px 18px;
    background:
      radial-gradient(120% 55% at 50% 0%, #ffffff 0%, rgba(255, 255, 255, 0) 60%),
      linear-gradient(180deg, #ffffff 0%, #fbfcfd 55%, #eceff2 100%);
    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, 0.95),
      inset 0 -2px 6px rgba(0, 0, 0, 0.06);
  }

  .screen {
    box-sizing: border-box;
    height: 190px;
    border-radius: 12px;
    overflow: hidden;
    background: linear-gradient(180deg, #fbfdfe, #eef2f5);
    box-shadow:
      inset 0 2px 6px rgba(20, 40, 60, 0.18),
      inset 0 0 0 1px #c9d0d6,
      0 1px 0 rgba(255, 255, 255, 0.9);
  }

  .screen-bar {
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 10px;
    background: linear-gradient(180deg, #7db5e0, #4a86bd 55%, #3a72a8);
    color: #ffffff;
    font-size: 9px;
    letter-spacing: 1.5px;
    text-shadow: 0 1px 1px rgba(0, 30, 60, 0.35);
  }

  .screen-bar .src {
    letter-spacing: 0.5px;
    opacity: 0.9;
    max-width: 120px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .screen-body {
    display: flex;
    gap: 10px;
    padding: 10px 10px 0;
    height: 120px;
  }

  .cover {
    width: 86px;
    height: 86px;
    flex: none;
    border-radius: 6px;
    overflow: hidden;
    background:
      radial-gradient(circle at 30% 22%, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0) 32%),
      linear-gradient(160deg, #bfe3f8 0%, #6fb4e0 40%, #2f7fb8 75%, #1d5c8f 100%);
    box-shadow:
      0 2px 5px rgba(0, 20, 40, 0.22),
      inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  }

  .cover img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .cover-note {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 46px;
    color: rgba(255, 255, 255, 0.95);
    text-shadow: 0 3px 8px rgba(0, 30, 60, 0.3);
  }

  .info {
    flex: 1;
    min-width: 0;
    padding-top: 2px;
  }

  .title {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.32;
    color: #2b3137;
    max-height: 35px;
    overflow: hidden;
  }

  .artist {
    margin-top: 4px;
    font-size: 10px;
    color: #6c757d;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .album {
    margin-top: 2px;
    font-size: 9px;
    color: #9aa1a8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .screen-progress {
    padding: 8px 10px 0;
  }

  .bar {
    height: 4px;
    border-radius: 2px;
    background: #d6dbe0;
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.12);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    border-radius: 2px;
    background: linear-gradient(90deg, #8fc3ea, #4a8fc9);
    transition: width 0.5s linear;
  }

  .times {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
    font-size: 8px;
    color: #8a929a;
    font-variant-numeric: tabular-nums;
  }

  .wheel {
    position: relative;
    width: 190px;
    height: 190px;
    margin: 20px auto 0;
    border-radius: 50%;
    background: radial-gradient(circle at 50% 30%, #ffffff 0%, #f7f9fa 40%, #e6eaee 68%, #d2d8dd 100%);
    box-shadow:
      inset 0 1px 2px #ffffff,
      inset 0 -2px 6px rgba(0, 0, 0, 0.06),
      0 2px 5px rgba(0, 0, 0, 0.08);
  }

  .wheel::after {
    content: '';
    position: absolute;
    inset: 34px;
    border-radius: 50%;
    box-shadow:
      inset 0 1px 2px rgba(0, 0, 0, 0.08),
      0 0 0 1px rgba(255, 255, 255, 0.7);
    pointer-events: none;
  }

  .zone {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #8f979e;
    cursor: pointer;
    z-index: 2;
    transition: color 0.15s ease;
  }

  .zone:hover {
    color: #5f676e;
  }

  .zone.top {
    top: 6px;
    left: 50%;
    transform: translateX(-50%);
    width: 90px;
    height: 40px;
  }

  .zone.left {
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 44px;
    height: 70px;
  }

  .zone.right {
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 44px;
    height: 70px;
  }

  .zone.bottom {
    bottom: 6px;
    left: 50%;
    transform: translateX(-50%);
    width: 90px;
    height: 40px;
  }

  .zone svg {
    display: block;
  }

  .menu-label {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 1.5px;
  }

  .center-btn {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 68px;
    height: 68px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #6f7780;
    cursor: pointer;
    background: radial-gradient(circle at 50% 30%, #ffffff, #f4f6f8 60%, #e2e7eb 100%);
    box-shadow:
      inset 0 1px 2px #ffffff,
      inset 0 0 0 1px rgba(0, 0, 0, 0.04),
      0 1px 3px rgba(0, 0, 0, 0.12);
    z-index: 3;
    transition: transform 0.1s ease;
  }

  .center-btn:active {
    transform: translate(-50%, -50%) scale(0.96);
  }

  .center-btn svg {
    display: block;
  }

  .scale-badge {
    position: absolute;
    top: 6px;
    left: 50%;
    transform: translateX(-50%);
    padding: 3px 11px;
    border-radius: 999px;
    font-size: 11px;
    letter-spacing: 1px;
    color: #5f676e;
    background: rgba(255, 255, 255, 0.85);
    border: 1px solid rgba(0, 0, 0, 0.12);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
    opacity: 0;
    transition: opacity 0.25s ease;
    pointer-events: none;
    z-index: 20;
  }

  .scale-badge.show {
    opacity: 1;
  }

  .resize-handle {
    position: absolute;
    right: 8px;
    bottom: 6px;
    width: 30px;
    height: 30px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 3px;
    padding: 7px;
    box-sizing: border-box;
    cursor: nwse-resize;
    opacity: 0.5;
    transition: opacity 0.2s ease;
    z-index: 10;
  }

  .resize-handle:hover {
    opacity: 1;
  }

  .resize-handle i {
    display: block;
    height: 1.5px;
    border-radius: 2px;
    background: #9aa1a8;
    transform: rotate(-45deg);
    transform-origin: right center;
  }

  .resize-handle i:nth-child(1) {
    width: 13px;
  }

  .resize-handle i:nth-child(2) {
    width: 9px;
  }

  .resize-handle i:nth-child(3) {
    width: 5px;
  }
`
