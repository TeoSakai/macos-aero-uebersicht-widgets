import { css, run } from 'uebersicht'

// ─────────────────────────────────────────────
//  配置
// ─────────────────────────────────────────────
const USER = 'TeoSakai'
const DEFAULT_SCALE = 0.85
const MIN_SCALE = 0.45
const MAX_SCALE = 1.5
const MARGIN = 54
const TOP = 440
const PANEL_W = 330
const PANEL_H = 300
const POS_KEY = 'aeroGitPosition'
const SCALE_KEY = 'aeroGitScale'
const CACHE_KEY = 'aeroGitCache'
const REFRESH_MS = 15 * 60 * 1000

const CAL_QUERY =
  `query { user(login: "${USER}") { contributionsCollection { contributionCalendar { ` +
  'totalContributions weeks { contributionDays { date contributionCount } } } } } }'

const COLORS = ['rgba(255,255,255,0.08)', '#0e4429', '#006d32', '#26a641', '#39d353']

const ACTIONS = {
  PushEvent: '推送',
  CreateEvent: '创建',
  PublicEvent: '公开仓库',
  WatchEvent: '标星',
  ForkEvent: 'Fork',
  PullRequestEvent: 'PR',
  IssuesEvent: 'Issue',
  ReleaseEvent: '发布',
  DeleteEvent: '删除',
  CommitCommentEvent: '评论',
}

// ── 位置与缩放状态 ─────────────────────────────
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

const WEATHER_POS_KEY = 'aeroWeatherPosition'
const WEATHER_SCALE_KEY = 'aeroWeatherScale'
const WEATHER_W = 330
const WEATHER_H = 440

const defaultPosition = () => {
  const size = PANEL_W * DEFAULT_SCALE
  try {
    const wp = JSON.parse(localStorage.getItem(WEATHER_POS_KEY))
    const ws = parseFloat(localStorage.getItem(WEATHER_SCALE_KEY)) || 1
    if (wp && typeof wp.x === 'number' && typeof wp.y === 'number') {
      return {
        x: Math.min(
          Math.max(wp.x + WEATHER_W * ws - size, 8),
          Math.max(8, window.innerWidth - size - 8)
        ),
        y: Math.max(8, wp.y + WEATHER_H * ws + 20),
      }
    }
  } catch (e) {}
  return {
    x: Math.max(8, window.innerWidth - size - MARGIN),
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

let saveTimer = null
let dispatchRef = null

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
  const el = document.querySelector('.gh-wrap')
  if (el) {
    el.style.transform = `scale(${scale})`
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
  }
  scheduleSave()
}

// ── 拖拽移动 ───────────────────────────────────
let drag = null

const onDragMove = (e) => {
  if (!drag) return
  const dx = e.clientX - drag.startX
  const dy = e.clientY - drag.startY
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 4) return
    drag.moved = true
  }
  position = clampPosition({ x: drag.x + dx, y: drag.y + dy })
  const el = document.querySelector('.gh-wrap')
  if (el) {
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
  }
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

// ── 拖拽缩放 ───────────────────────────────────
let resizing = null

const onResizeMove = (e) => {
  if (!resizing) return
  setScale((e.clientX - resizing.anchorX) / PANEL_W)
}

const endResize = () => {
  resizing = null
  save()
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
  const el = document.querySelector('.gh-wrap')
  if (el) {
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
    el.style.transform = `scale(${scale})`
  }
  save()
}

// ── 数据 ───────────────────────────────────────
const loadCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || null
  } catch (e) {
    return null
  }
}

let git = loadCache()

const fetchGit = () => {
  const calCmd = `gh api graphql -f query='${CAL_QUERY}'`
  const evCmd = `gh api 'users/${USER}/events/public?per_page=8'`
  return Promise.all([run(calCmd), run(evCmd).catch(() => '[]')])
    .then(([calOut, evOut]) => {
      const cal = JSON.parse(calOut).data.user.contributionsCollection.contributionCalendar
      let events = []
      try {
        events = JSON.parse(evOut)
      } catch (e) {}
      const data = {
        total: cal.totalContributions,
        weeks: cal.weeks.slice(-26).map((w) =>
          (w.contributionDays || []).map((d) => d.contributionCount)
        ),
        events: (events || []).slice(0, 4).map((e) => ({
          type: e.type,
          repo: (e.repo && e.repo.name) || '',
          at: e.created_at,
        })),
        fetchedAt: Date.now(),
      }
      git = data
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(data))
      } catch (e) {}
      dispatchRef && dispatchRef({ output: String(Date.now()) })
    })
    .catch(() => {})
}

export const init = (dispatch) => {
  dispatchRef = dispatch
  if (window.__aeroGitTimer) clearInterval(window.__aeroGitTimer)
  fetchGit()
  window.__aeroGitTimer = setInterval(fetchGit, REFRESH_MS)
}

const level = (n) => {
  if (!n) return 0
  if (n <= 1) return 1
  if (n <= 3) return 2
  if (n <= 6) return 3
  return 4
}

const ago = (iso) => {
  const t = (Date.now() - new Date(iso).getTime()) / 1000
  if (t < 60) return '刚刚'
  if (t < 3600) return `${Math.floor(t / 60)} 分钟前`
  if (t < 86400) return `${Math.floor(t / 3600)} 小时前`
  return `${Math.floor(t / 86400)} 天前`
}

const pad = (n) => String(n).padStart(2, '0')

export const render = () => {
  const g = git || {}
  const weeks = g.weeks || []
  const events = g.events || []
  const updated = g.fetchedAt
    ? `${pad(new Date(g.fetchedAt).getHours())}:${pad(new Date(g.fetchedAt).getMinutes())}`
    : '--:--'

  return (
    <div
      className="gh-wrap"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: `scale(${scale})`,
      }}
      onMouseDown={startDrag}
      onWheel={onWheel}
      onContextMenu={resetAll}
    >
      <div className="panel">
        <div className="head">
          <div className="brand">GITHUB</div>
          <div className="user">@{USER}</div>
        </div>

        <div className="total">
          <b>{g.total == null ? '--' : g.total}</b>
          <span>过去一年贡献</span>
        </div>

        <div className="heatmap">
          {weeks.map((days, wi) => (
            <div className="week" key={wi}>
              {days.map((n, di) => (
                <div
                  key={di}
                  className="cell"
                  style={{ background: COLORS[level(n)] }}
                  title={`${n} 次`}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="events">
          {events.length ? (
            events.map((e, i) => (
              <div className="ev" key={i}>
                <span className="act">{ACTIONS[e.type] || e.type.replace('Event', '')}</span>
                <span className="repo">{String(e.repo).split('/').pop()}</span>
                <span className="ago">{ago(e.at)}</span>
              </div>
            ))
          ) : (
            <div className="empty">暂无公开动态</div>
          )}
        </div>

        <div className="updated">{updated} 更新</div>

        <div className="resize-handle" onMouseDown={startResize}>
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}

export const className = css`
  width: 330px;
  font-family: 'Avenir Next', 'Helvetica Neue', 'PingFang SC', sans-serif;
  -webkit-font-smoothing: antialiased;
  user-select: none;

  .gh-wrap {
    position: fixed;
    transform-origin: top left;
    cursor: grab;
  }

  .panel {
    position: relative;
    box-sizing: border-box;
    width: 330px;
    padding: 16px 20px 14px;
    border-radius: 40px;
    background:
      radial-gradient(120% 50% at 50% 0%, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0) 60%),
      linear-gradient(160deg, rgba(24, 28, 34, 0.9) 0%, rgba(10, 13, 17, 0.93) 50%, rgba(18, 22, 28, 0.9) 100%);
    -webkit-backdrop-filter: blur(24px) saturate(1.2);
    backdrop-filter: blur(24px) saturate(1.2);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.14),
      inset 0 -14px 30px rgba(0, 0, 0, 0.3),
      0 22px 45px rgba(0, 0, 0, 0.45),
      0 0 0 1px rgba(255, 255, 255, 0.04);
    overflow: hidden;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .brand {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 3px;
    color: rgba(220, 230, 240, 0.55);
  }

  .user {
    font-size: 11px;
    letter-spacing: 0.5px;
    color: #f2f6fa;
  }

  .total {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-top: 8px;
  }

  .total b {
    font-size: 38px;
    font-weight: 600;
    line-height: 1;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 0 20px rgba(57, 211, 83, 0.35);
  }

  .total span {
    font-size: 10px;
    letter-spacing: 1px;
    color: rgba(210, 225, 240, 0.55);
  }

  .heatmap {
    display: flex;
    gap: 2px;
    margin-top: 12px;
    justify-content: center;
  }

  .week {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .cell {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05);
  }

  .events {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 74px;
  }

  .ev {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10px;
  }

  .act {
    flex: none;
    width: 54px;
    font-weight: 600;
    color: #4fd1c5;
    white-space: nowrap;
  }

  .repo {
    flex: 1;
    min-width: 0;
    color: #e6edf3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ago {
    flex: none;
    font-size: 9px;
    color: rgba(200, 215, 230, 0.5);
    font-variant-numeric: tabular-nums;
  }

  .empty {
    font-size: 10px;
    color: rgba(200, 215, 230, 0.5);
    text-align: center;
    padding: 20px 0;
  }

  .updated {
    margin-top: 8px;
    text-align: center;
    font-size: 8px;
    letter-spacing: 1.5px;
    color: rgba(200, 215, 230, 0.4);
  }

  .resize-handle {
    position: absolute;
    right: 14px;
    bottom: 10px;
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
    opacity: 0.55;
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
    background: rgba(230, 240, 250, 0.6);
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
