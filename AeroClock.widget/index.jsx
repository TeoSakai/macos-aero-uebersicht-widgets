import { css } from 'uebersicht'

// ─────────────────────────────────────────────
//  可调参数
// ─────────────────────────────────────────────
const DEFAULT_SCALE = 1 // 初始缩放，1 = 100%
const MIN_SCALE = 0.45
const MAX_SCALE = 1.8
const MARGIN = 54 // 默认距屏幕右上角的距离
const PANEL_W = 290
const PANEL_H = 290
const POS_KEY = 'aeroClockPosition'
const SCALE_KEY = 'aeroClockScale'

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

const defaultPosition = () => ({
  x: Math.max(8, window.innerWidth - PANEL_W * DEFAULT_SCALE - MARGIN),
  y: MARGIN,
})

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

let dispatchRef = null
let hintUntil = 0
let refreshTimer = null
let saveTimer = null

const refresh = () => {
  if (dispatchRef) dispatchRef({ output: String(Date.now()) })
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
  const el = document.querySelector('.aero-clock')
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
  const el = document.querySelector('.aero-clock')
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

// ── 缩放：右下角手柄拖动 / 滚轮 ────────────────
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

// ── 右键复位 ───────────────────────────────────
const resetAll = (e) => {
  e.preventDefault()
  scale = clampScale(DEFAULT_SCALE)
  position = clampPosition(defaultPosition())
  const el = document.querySelector('.aero-clock')
  if (el) {
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
    el.style.transform = `scale(${scale})`
  }
  save()
  refresh()
}

export const refreshFrequency = false

export const init = (dispatch) => {
  dispatchRef = dispatch
  const tick = () => dispatch({ output: String(Date.now()) })
  tick()
  if (window.__aeroClockTimer) clearInterval(window.__aeroClockTimer)
  window.__aeroClockTimer = setInterval(tick, 1000)
}

const BUBBLES = [
  { left: '15%', size: 13, delay: 0.0, dur: 6.6 },
  { left: '27%', size: 7,  delay: 2.4, dur: 5.2 },
  { left: '39%', size: 17, delay: 1.1, dur: 7.9 },
  { left: '53%', size: 9,  delay: 3.6, dur: 6.1 },
  { left: '64%', size: 6,  delay: 0.6, dur: 4.9 },
  { left: '73%', size: 14, delay: 4.2, dur: 7.3 },
  { left: '84%', size: 8,  delay: 1.8, dur: 5.7 },
  { left: '46%', size: 5,  delay: 5.0, dur: 4.5 },
  { left: '21%', size: 9,  delay: 3.0, dur: 6.8 },
  { left: '58%', size: 11, delay: 0.9, dur: 7.6 },
]

export const render = () => {
  const now = new Date()
  const h = now.getHours()
  const m = now.getMinutes()
  const s = now.getSeconds()

  const hourDeg = (h % 12) * 30 + m * 0.5
  const minuteDeg = m * 6 + s * 0.1
  const secondDeg = s * 6

  return (
    <div
      className="aero-clock"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: `scale(${scale})`,
      }}
      onMouseDown={startDrag}
      onWheel={onWheel}
      onContextMenu={resetAll}
    >
      <div className={'scale-badge' + (Date.now() < hintUntil ? ' show' : '')}>
        {Math.round(scale * 100)}%
      </div>

      <div className="orb">
          <div className="orb-gloss" />

          <div className="ticks">
            {Array.from({ length: 60 }).map((_, i) => (
              <div
                key={i}
                className={i % 5 === 0 ? 'tick major' : 'tick'}
                style={{ transform: `rotate(${i * 6}deg)` }}
              />
            ))}
          </div>

          <div className="bubbles">
            {BUBBLES.map((b, i) => (
              <span
                key={i}
                className="bubble"
                style={{
                  left: b.left,
                  width: `${b.size}px`,
                  height: `${b.size}px`,
                  animationDelay: `${b.delay}s`,
                  animationDuration: `${b.dur}s`,
                }}
              />
            ))}
          </div>

          <div
            className="hand hour"
            style={{ transform: `translateX(-50%) rotate(${hourDeg}deg)` }}
          />
          <div
            className="hand minute"
            style={{ transform: `translateX(-50%) rotate(${minuteDeg}deg)` }}
          />
          <div
            className="hand second"
            style={{ transform: `translateX(-50%) rotate(${secondDeg}deg)` }}
          />
          <div className="cap" />
        </div>
    </div>
  )
}

export const className = css`
  width: 290px;
  font-family: 'Avenir Next', 'Helvetica Neue', 'PingFang SC', sans-serif;
  -webkit-font-smoothing: antialiased;
  user-select: none;

  .aero-clock {
    position: fixed;
    transform-origin: top left;
    cursor: grab;
  }

  .orb {
    position: relative;
    width: 290px;
    height: 290px;
    border-radius: 50%;
    background:
      radial-gradient(circle at 32% 24%, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0) 26%),
      radial-gradient(circle at 50% 115%, #072f57 0%, #0a4f8c 24%, #1f83c8 48%, #6dc4ee 70%, #c8eeff 88%, #eefbff 100%);
    box-shadow:
      inset 0 0 0 2px rgba(255, 255, 255, 0.5),
      inset 0 -22px 48px rgba(0, 20, 50, 0.6),
      inset 0 -30px 44px rgba(140, 225, 255, 0.22),
      inset 0 10px 24px rgba(255, 255, 255, 0.35),
      0 18px 34px rgba(0, 25, 55, 0.4),
      0 0 70px rgba(90, 190, 255, 0.2);
    overflow: hidden;
    animation: float 7s ease-in-out infinite;
  }

  .orb-gloss {
    position: absolute;
    top: 7%;
    left: 10%;
    width: 52%;
    height: 26%;
    border-radius: 50%;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0));
    transform: rotate(-16deg);
    filter: blur(1px);
    pointer-events: none;
  }

  .ticks {
    position: absolute;
    inset: 0;
  }

  .tick {
    position: absolute;
    inset: 0;
  }

  .tick::before {
    content: '';
    position: absolute;
    left: 50%;
    top: 12px;
    width: 1.5px;
    height: 7px;
    margin-left: -0.75px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.45);
  }

  .tick.major::before {
    width: 3px;
    height: 13px;
    margin-left: -1.5px;
    background: #ffffff;
    box-shadow: 0 0 6px rgba(180, 235, 255, 0.9);
  }

  .bubbles {
    position: absolute;
    inset: 0;
  }

  .bubble {
    position: absolute;
    bottom: -26px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.98), rgba(215, 243, 255, 0.5) 45%, rgba(255, 255, 255, 0.08) 75%);
    box-shadow:
      inset 0 0 4px rgba(255, 255, 255, 0.95),
      0 0 10px rgba(180, 230, 255, 0.45);
    opacity: 0;
    animation: rise linear infinite;
  }

  .hand {
    position: absolute;
    left: 50%;
    bottom: 50%;
    transform-origin: 50% 100%;
    border-radius: 99px;
    z-index: 3;
  }

  .hand.hour {
    width: 9px;
    height: 78px;
    background: linear-gradient(90deg, #cfe9f7 0%, #ffffff 45%, #d6edf9 100%);
    box-shadow:
      0 3px 6px rgba(0, 20, 50, 0.45),
      inset 0 0 0 1px rgba(120, 170, 200, 0.4);
  }

  .hand.minute {
    width: 7px;
    height: 110px;
    background: linear-gradient(90deg, #d9f0fb 0%, #ffffff 45%, #dff2fc 100%);
    box-shadow:
      0 3px 6px rgba(0, 20, 50, 0.4),
      inset 0 0 0 1px rgba(120, 170, 200, 0.35);
  }

  .hand.second {
    width: 3px;
    height: 126px;
    background: linear-gradient(180deg, #ffe08a 0%, #ffb13d 45%, #ff8412 100%);
    box-shadow:
      0 0 10px rgba(255, 160, 50, 0.75),
      0 3px 5px rgba(0, 20, 50, 0.35);
  }

  .cap {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 22px;
    height: 22px;
    margin: -11px 0 0 -11px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #ffffff 0%, #dbeefe 35%, #8fb6cf 75%, #557a93 100%);
    box-shadow:
      0 2px 6px rgba(0, 20, 50, 0.5),
      inset 0 0 0 1px rgba(255, 255, 255, 0.8);
    z-index: 5;
  }

  .digital {
    margin-top: 20px;
    text-align: center;
  }

  .time {
    font-size: 46px;
    font-weight: 600;
    letter-spacing: 1px;
    line-height: 1;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    text-shadow:
      0 2px 0 rgba(0, 40, 80, 0.35),
      0 0 22px rgba(170, 230, 255, 0.75);
  }

  .time .sec {
    font-size: 24px;
    font-weight: 500;
    letter-spacing: 0;
    margin-left: 2px;
    opacity: 0.8;
  }

  .date {
    margin-top: 9px;
    font-size: 13px;
    letter-spacing: 2.5px;
    color: rgba(235, 250, 255, 0.82);
    text-shadow: 0 1px 2px rgba(0, 30, 60, 0.4);
  }

  .date i {
    font-style: normal;
    opacity: 0.5;
    margin: 0 4px;
  }

  .brand {
    margin-top: 12px;
    font-size: 9px;
    letter-spacing: 0.4em;
    color: rgba(220, 245, 255, 0.45);
  }

  .scale-badge {
    position: absolute;
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    padding: 3px 11px;
    border-radius: 999px;
    font-size: 11px;
    letter-spacing: 1px;
    color: rgba(255, 255, 255, 0.95);
    background: rgba(8, 60, 110, 0.45);
    border: 1px solid rgba(255, 255, 255, 0.35);
    opacity: 0;
    transition: opacity 0.25s ease;
    pointer-events: none;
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
    background: rgba(255, 255, 255, 0.95);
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

  @keyframes rise {
    0% {
      transform: translateY(0) scale(0.7);
      opacity: 0;
    }
    12% {
      opacity: 0.85;
    }
    85% {
      opacity: 0.45;
    }
    100% {
      transform: translateY(-320px) scale(1.1);
      opacity: 0;
    }
  }

  @keyframes float {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-7px);
    }
  }

`
