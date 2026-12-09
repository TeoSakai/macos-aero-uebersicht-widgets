import { css, run } from 'uebersicht'

// ─────────────────────────────────────────────
//  城市与外观配置
// ─────────────────────────────────────────────
const CITIES = [
  { name: '成都', lat: 30.5728, lon: 104.0668 },
  { name: '德阳', lat: 31.128, lon: 104.398 },
  { name: '重庆', lat: 29.563, lon: 106.5516 },
  { name: '北京', lat: 39.9042, lon: 116.4074 },
  { name: '上海', lat: 31.2304, lon: 121.4737 },
  { name: '广州', lat: 23.1291, lon: 113.2644 },
  { name: '深圳', lat: 22.5431, lon: 114.0579 },
  { name: '杭州', lat: 30.2741, lon: 120.1551 },
  { name: '西安', lat: 34.3416, lon: 108.9398 },
  { name: '武汉', lat: 30.5928, lon: 114.3055 },
]

const CITY_KEY = 'aeroWeatherCity'
const LOC_KEY = 'aeroWeatherDetected'
const DEFAULT_CITY = '德阳'

const loadCityIndex = () => {
  const v = parseInt(localStorage.getItem(CITY_KEY), 10)
  if (Number.isFinite(v) && v >= 0 && v < CITIES.length) return v
  const i = CITIES.findIndex((c) => c.name === DEFAULT_CITY)
  return i >= 0 ? i : 0
}

const loadDetected = () => {
  try {
    const d = JSON.parse(localStorage.getItem(LOC_KEY))
    if (d && typeof d.lat === 'number' && typeof d.lon === 'number') return d
  } catch (e) {}
  return null
}

let cityIndex = loadCityIndex()
let detectedCity = loadDetected()
let pickerOpen = false

const currentCity = () => detectedCity || CITIES[cityIndex] || CITIES[0]

const DEFAULT_SCALE = 0.85
const MIN_SCALE = 0.45
const MAX_SCALE = 1.5
const MARGIN = 54
const TOP = 54
const PANEL_W = 330
const PANEL_H = 440
const POS_KEY = 'aeroWeatherPosition'
const SCALE_KEY = 'aeroWeatherScale'
const CACHE_KEY = 'aeroWeatherCache'
const REFRESH_MS = 15 * 60 * 1000

const apiUrl = (c) =>
  'https://api.open-meteo.com/v1/forecast' +
  `?latitude=${c.lat}&longitude=${c.lon}` +
  '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min' +
  '&timezone=auto&forecast_days=4'

const aqiUrl = (c) =>
  'https://air-quality-api.open-meteo.com/v1/air-quality' +
  `?latitude=${c.lat}&longitude=${c.lon}` +
  '&current=us_aqi,pm2_5&timezone=auto'

const WMO = {
  0: { label: '晴', icon: 'clear' },
  1: { label: '大部晴朗', icon: 'partly' },
  2: { label: '多云', icon: 'partly' },
  3: { label: '阴', icon: 'cloudy' },
  45: { label: '雾', icon: 'fog' },
  48: { label: '雾凇', icon: 'fog' },
  51: { label: '毛毛雨', icon: 'drizzle' },
  53: { label: '毛毛雨', icon: 'drizzle' },
  55: { label: '毛毛雨', icon: 'drizzle' },
  56: { label: '冻毛毛雨', icon: 'drizzle' },
  57: { label: '冻毛毛雨', icon: 'drizzle' },
  61: { label: '小雨', icon: 'rain' },
  63: { label: '中雨', icon: 'rain' },
  65: { label: '大雨', icon: 'rain' },
  66: { label: '冻雨', icon: 'rain' },
  67: { label: '冻雨', icon: 'rain' },
  71: { label: '小雪', icon: 'snow' },
  73: { label: '中雪', icon: 'snow' },
  75: { label: '大雪', icon: 'snow' },
  77: { label: '雪粒', icon: 'snow' },
  80: { label: '阵雨', icon: 'rain' },
  81: { label: '阵雨', icon: 'rain' },
  82: { label: '强阵雨', icon: 'rain' },
  85: { label: '阵雪', icon: 'snow' },
  86: { label: '阵雪', icon: 'snow' },
  95: { label: '雷阵雨', icon: 'thunder' },
  96: { label: '雷阵雨伴冰雹', icon: 'thunder' },
  99: { label: '雷阵雨伴冰雹', icon: 'thunder' },
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const aqiInfo = (v) => {
  if (v == null) return { label: '--', color: '#9aa1a8' }
  if (v <= 50) return { label: '优', color: '#3fbf6f' }
  if (v <= 100) return { label: '良', color: '#d9b23a' }
  if (v <= 150) return { label: '轻度污染', color: '#e88a2a' }
  if (v <= 200) return { label: '中度污染', color: '#e05545' }
  if (v <= 300) return { label: '重度污染', color: '#9b59b6' }
  return { label: '严重污染', color: '#7d3c3c' }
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

const defaultPosition = () => ({
  x: Math.max(8, window.innerWidth - PANEL_W * DEFAULT_SCALE - MARGIN),
  y: TOP,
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
  const el = document.querySelector('.weather-wrap')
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
  position = clampPosition({
    x: drag.x + dx,
    y: drag.y + dy,
  })
  const el = document.querySelector('.weather-wrap')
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
  const el = document.querySelector('.weather-wrap')
  if (el) {
    el.style.left = `${position.x}px`
    el.style.top = `${position.y}px`
    el.style.transform = `scale(${scale})`
  }
  save()
}

// ── 天气数据 ───────────────────────────────────
const loadCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || null
  } catch (e) {
    return null
  }
}

let weather = loadCache()

const normalize = (d, aqi) => {
  const c = d.current || {}
  const dd = d.daily || {}
  return {
    temp: c.temperature_2m,
    feels: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    wind: c.wind_speed_10m,
    code: c.weather_code,
    isDay: c.is_day === 1,
    time: c.time,
    aqi: aqi ? { us: aqi.us_aqi, pm25: aqi.pm_2_5 } : null,
    days: (dd.time || []).map((t, i) => ({
      date: t,
      code: dd.weather_code ? dd.weather_code[i] : 0,
      max: dd.temperature_2m_max ? dd.temperature_2m_max[i] : null,
      min: dd.temperature_2m_min ? dd.temperature_2m_min[i] : null,
    })),
  }
}

const fetchWeather = () => {
  const c = currentCity()
  const weatherCmd = `/usr/bin/curl -s --max-time 15 '${apiUrl(c)}'`
  const aqiCmd = `/usr/bin/curl -s --max-time 15 '${aqiUrl(c)}'`
  return Promise.all([run(weatherCmd), run(aqiCmd).catch(() => '')])
    .then(([out, aqiOut]) => {
      const data = JSON.parse(out)
      let aqi = null
      try {
        aqi = JSON.parse(aqiOut).current || null
      } catch (e) {}
      weather = normalize(data, aqi)
      weather.city = c.name
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(weather))
      } catch (e) {}
      dispatchRef && dispatchRef({ output: String(Date.now()) })
    })
    .catch(() => {})
}

const refreshView = () => {
  dispatchRef && dispatchRef({ output: String(Date.now()) })
}

const toggleCityPicker = (e) => {
  e.stopPropagation()
  pickerOpen = !pickerOpen
  refreshView()
}

const selectCity = (i, e) => {
  e.stopPropagation()
  cityIndex = i
  detectedCity = null
  pickerOpen = false
  try {
    localStorage.setItem(CITY_KEY, String(i))
    localStorage.removeItem(LOC_KEY)
  } catch (e) {}
  refreshView()
  fetchWeather()
}

const autoLocate = (e) => {
  if (e) e.stopPropagation()
  pickerOpen = false
  refreshView()

  const reverse = (lat, lon) =>
    run(
      `/usr/bin/curl -s --max-time 10 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh'`
    ).then((out) => {
      const d = JSON.parse(out)
      return { name: d.city || d.locality || '当前位置', lat, lon }
    })

  const apply = (city) => {
    if (!city || typeof city.lat !== 'number') return
    detectedCity = city
    try {
      localStorage.setItem(LOC_KEY, JSON.stringify(city))
    } catch (e) {}
    refreshView()
    fetchWeather()
  }

  const ipFallback = () =>
    run("/usr/bin/curl -s --max-time 8 'https://myip.ipip.net'")
      .then((txt) => {
        const m = String(txt).match(/来自于：\s*([^\n]+)/)
        if (!m) throw new Error('no ip location')
        const parts = m[1].trim().split(/\s+/)
        const name = parts.length >= 3 ? parts[2] : parts[parts.length - 1]
        return run(
          `/usr/bin/curl -s --max-time 10 'https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=zh&format=json'`
        ).then((out) => {
          const d = JSON.parse(out)
          const r = d.results && d.results[0]
          if (!r) throw new Error('no geocode')
          return { name: r.name || name, lat: r.latitude, lon: r.longitude }
        })
      })
      .then(apply)
      .catch(() => {})

  if (!navigator.geolocation) {
    ipFallback()
    return
  }

  let settled = false
  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    ipFallback()
  }, 12000)

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      const coords = pos && pos.coords ? pos.coords : pos
      if (!coords || typeof coords.latitude !== 'number') {
        ipFallback()
        return
      }
      reverse(coords.latitude, coords.longitude).then(apply).catch(ipFallback)
    },
    () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      ipFallback()
    }
  )
}

export const init = (dispatch) => {
  dispatchRef = dispatch
  if (window.__aeroWeatherTimer) clearInterval(window.__aeroWeatherTimer)
  fetchWeather()
  window.__aeroWeatherTimer = setInterval(fetchWeather, REFRESH_MS)
}

// ── 图标 ───────────────────────────────────────
const WeatherIcon = ({ type, isDay = true, size = 120 }) => {
  const showSun = type === 'clear' || type === 'partly'
  const showCloud = type !== 'clear'
  return (
    <div className="wicon" style={{ width: size, height: size }}>
      {showSun && <div className={isDay ? 'sun' : 'moon'} />}
      {showCloud && <div className="cloud" />}
      {(type === 'rain' || type === 'drizzle' || type === 'thunder') && (
        <div className="drops">
          <i />
          <i />
          <i />
        </div>
      )}
      {type === 'snow' && (
        <div className="flakes">
          <i />
          <i />
          <i />
        </div>
      )}
      {type === 'thunder' && <div className="bolt" />}
      {type === 'fog' && (
        <div className="fog">
          <i />
          <i />
          <i />
        </div>
      )}
    </div>
  )
}

const wd = (dateStr) => {
  const d = new Date(`${dateStr}T12:00:00`)
  return WEEK[d.getDay()] || ''
}

const fmt = (n) => (n == null ? '--' : Math.round(n))

export const render = () => {
  const w = weather || {}
  const city = currentCity()
  const info = WMO[w.code] || { label: '--', icon: 'cloudy' }
  const days = (w.days || []).slice(1, 4)
  const today = (w.days || [])[0] || {}
  const updated = w.time ? String(w.time).slice(11, 16) : '--:--'
  const aq = aqiInfo(w.aqi && w.aqi.us)

  return (
    <div
      className="weather-wrap"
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
          <div
            className="city"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={toggleCityPicker}
          >
            {city.name}
            <span className="chev">⌄</span>
          </div>
          <div className="badge">NOW</div>
        </div>

        {pickerOpen && (
          <div className="city-menu" onMouseDown={(e) => e.stopPropagation()}>
            <div
              className={'city-item auto' + (detectedCity ? ' active' : '')}
              onClick={autoLocate}
            >
              📍 自动定位
            </div>
            {CITIES.map((c, i) => (
              <div
                key={c.name}
                className={'city-item' + (i === cityIndex ? ' active' : '')}
                onClick={(e) => selectCity(i, e)}
              >
                {c.name}
              </div>
            ))}
          </div>
        )}

        <div className="scene">
          <WeatherIcon type={info.icon} isDay={w.isDay !== false} size={126} />
        </div>

        <div className="temp">
          {fmt(w.temp)}
          <span>°</span>
        </div>
        <div className="cond">
          {info.label} · 体感 {fmt(w.feels)}°
        </div>
        <div className="hilo">
          最高 {fmt(today.max)}° · 最低 {fmt(today.min)}°
        </div>

        <div className="stats">
          <div className="stat">
            <span>湿度</span>
            <b>{fmt(w.humidity)}%</b>
          </div>
          <div className="stat">
            <span>风速</span>
            <b>{fmt(w.wind)} km/h</b>
          </div>
          <div className="stat">
            <span>空气质量</span>
            <b className="aqi">
              <i style={{ background: aq.color }} />
              {fmt(w.aqi && w.aqi.us)} {aq.label}
            </b>
          </div>
        </div>

        <div className="forecast">
          {days.map((d, i) => {
            const di = WMO[d.code] || { icon: 'cloudy' }
            return (
              <div className="day" key={i}>
                <div className="dname">{wd(d.date)}</div>
                <WeatherIcon type={di.icon} isDay size={32} />
                <div className="dtemp">
                  {fmt(d.max)}°<span>/{fmt(d.min)}°</span>
                </div>
              </div>
            )
          })}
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

  .weather-wrap {
    position: fixed;
    transform-origin: top left;
    cursor: grab;
  }

  .panel {
    position: relative;
    box-sizing: border-box;
    width: 330px;
    padding: 18px 20px 14px;
    border-radius: 42px;
    background:
      radial-gradient(80% 55% at 30% 12%, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0) 55%),
      linear-gradient(150deg, rgba(255, 255, 255, 0.72) 0%, rgba(235, 245, 252, 0.42) 30%, rgba(185, 210, 228, 0.32) 70%, rgba(110, 140, 165, 0.42) 100%);
    -webkit-backdrop-filter: blur(18px) saturate(1.25);
    backdrop-filter: blur(18px) saturate(1.25);
    border: 1px solid rgba(255, 255, 255, 0.6);
    box-shadow:
      inset 0 2px 4px rgba(255, 255, 255, 0.95),
      inset 0 -6px 14px rgba(15, 45, 80, 0.22),
      inset 0 0 0 1px rgba(255, 255, 255, 0.35),
      0 22px 45px rgba(0, 20, 40, 0.32);
    overflow: hidden;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .city {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 2px;
    color: #24303a;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);
    cursor: pointer;
  }

  .chev {
    font-size: 10px;
    opacity: 0.6;
    letter-spacing: 0;
  }

  .city-menu {
    position: absolute;
    top: 42px;
    left: 18px;
    right: 18px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    padding: 10px;
    border-radius: 18px;
    background: rgba(15, 30, 45, 0.68);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
    border: 1px solid rgba(255, 255, 255, 0.25);
    box-shadow: 0 14px 30px rgba(0, 20, 40, 0.35);
    z-index: 20;
  }

  .city-item {
    padding: 8px 0;
    text-align: center;
    border-radius: 10px;
    font-size: 11px;
    color: #eaf6ff;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.14);
    cursor: pointer;
  }

  .city-item.auto {
    grid-column: 1 / -1;
    font-weight: 600;
  }

  .city-item:hover {
    background: rgba(255, 255, 255, 0.2);
  }

  .city-item.active {
    background: rgba(255, 255, 255, 0.3);
    color: #ffffff;
    font-weight: 600;
  }

  .badge {
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 9px;
    letter-spacing: 2px;
    color: rgba(40, 55, 70, 0.8);
    background: rgba(255, 255, 255, 0.45);
    border: 1px solid rgba(255, 255, 255, 0.7);
  }

  .scene {
    height: 132px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 2px;
  }

  .temp {
    font-size: 64px;
    font-weight: 600;
    line-height: 1;
    color: #1f2a33;
    text-align: center;
    letter-spacing: -1px;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55);
  }

  .temp span {
    font-size: 28px;
    vertical-align: super;
    margin-left: 2px;
    opacity: 0.9;
  }

  .cond {
    margin-top: 6px;
    text-align: center;
    font-size: 13px;
    letter-spacing: 1px;
    color: rgba(35, 50, 65, 0.85);
  }

  .hilo {
    margin-top: 4px;
    text-align: center;
    font-size: 10px;
    letter-spacing: 1.5px;
    color: rgba(55, 70, 85, 0.6);
  }

  .stats {
    display: flex;
    gap: 10px;
    margin-top: 14px;
  }

  .stat {
    flex: 1;
    padding: 8px 12px;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.34);
    border: 1px solid rgba(255, 255, 255, 0.6);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.75),
      inset 0 -2px 5px rgba(0, 40, 80, 0.08);
  }

  .stat span {
    display: block;
    font-size: 9px;
    letter-spacing: 1.5px;
    color: rgba(60, 75, 90, 0.65);
  }

  .stat b {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    font-weight: 600;
    color: #22303b;
    font-variant-numeric: tabular-nums;
  }

  .stat b.aqi {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .stat b.aqi i {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex: none;
    box-shadow: 0 0 5px rgba(0, 0, 0, 0.15);
  }

  .forecast {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }

  .day {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 8px 4px 6px;
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.3);
    border: 1px solid rgba(255, 255, 255, 0.55);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }

  .dname {
    font-size: 9px;
    letter-spacing: 1px;
    color: rgba(60, 75, 90, 0.65);
  }

  .dtemp {
    font-size: 10px;
    font-weight: 600;
    color: #22303b;
    font-variant-numeric: tabular-nums;
  }

  .dtemp span {
    font-weight: 400;
    opacity: 0.55;
  }

  .updated {
    margin-top: 10px;
    text-align: center;
    font-size: 8px;
    letter-spacing: 1.5px;
    color: rgba(60, 75, 90, 0.5);
  }

  .resize-handle {
    position: absolute;
    right: 14px;
    bottom: 12px;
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
    background: rgba(50, 65, 80, 0.75);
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

  /* ── weather illustration ─────────────────── */
  .wicon {
    position: relative;
  }

  .sun {
    position: absolute;
    right: 12%;
    top: 4%;
    width: 52%;
    height: 52%;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #fffdf0 0%, #ffe27a 40%, #ffb02e 76%, #ff8a1c 100%);
    box-shadow:
      0 0 28px rgba(255, 195, 75, 0.7),
      inset 0 2px 6px rgba(255, 255, 255, 0.8);
  }

  .sun::before {
    content: '';
    position: absolute;
    inset: -22%;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 210, 100, 0.4) 0%, rgba(255, 210, 100, 0) 70%);
  }

  .moon {
    position: absolute;
    right: 14%;
    top: 6%;
    width: 46%;
    height: 46%;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #ffffff 0%, #e6f1fa 50%, #b8cede 100%);
    box-shadow:
      0 0 24px rgba(200, 230, 255, 0.55),
      inset 0 2px 6px rgba(255, 255, 255, 0.9);
  }

  .cloud {
    position: absolute;
    left: 8%;
    bottom: 18%;
    width: 72%;
    height: 34%;
    border-radius: 999px;
    background: linear-gradient(180deg, #ffffff 0%, #dcecf6 100%);
    box-shadow:
      0 8px 18px rgba(0, 30, 60, 0.22),
      inset 0 2px 2px rgba(255, 255, 255, 0.95);
  }

  .cloud::before,
  .cloud::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    background: inherit;
  }

  .cloud::before {
    width: 46%;
    height: 128%;
    left: 6%;
    top: -54%;
  }

  .cloud::after {
    width: 34%;
    height: 96%;
    right: 14%;
    top: -34%;
  }

  .drops {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 22%;
  }

  .drops i {
    position: absolute;
    bottom: 0;
    width: 5%;
    height: 70%;
    border-radius: 999px;
    background: linear-gradient(180deg, #c9f1ff 0%, #4aa8e8 100%);
    transform: rotate(12deg);
    box-shadow: 0 0 6px rgba(120, 210, 255, 0.6);
  }

  .drops i:nth-child(1) {
    left: 28%;
  }

  .drops i:nth-child(2) {
    left: 48%;
    height: 58%;
  }

  .drops i:nth-child(3) {
    left: 68%;
  }

  .flakes {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2%;
    height: 18%;
  }

  .flakes i {
    position: absolute;
    bottom: 0;
    width: 7%;
    height: 7%;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 0 6px rgba(210, 240, 255, 0.8);
  }

  .flakes i:nth-child(1) {
    left: 28%;
  }

  .flakes i:nth-child(2) {
    left: 48%;
    bottom: 30%;
  }

  .flakes i:nth-child(3) {
    left: 68%;
  }

  .bolt {
    position: absolute;
    left: 46%;
    bottom: 4%;
    width: 16%;
    height: 26%;
    background: linear-gradient(180deg, #fff3a8 0%, #ffc21f 100%);
    clip-path: polygon(55% 0, 15% 55%, 45% 55%, 30% 100%, 85% 40%, 52% 40%);
    filter: drop-shadow(0 0 6px rgba(255, 210, 60, 0.8));
  }

  .fog {
    position: absolute;
    left: 10%;
    right: 10%;
    bottom: 8%;
    height: 30%;
  }

  .fog i {
    position: absolute;
    height: 8%;
    border-radius: 999px;
    background: rgba(100, 120, 140, 0.55);
  }

  .fog i:nth-child(1) {
    left: 0;
    right: 18%;
    bottom: 0;
  }

  .fog i:nth-child(2) {
    left: 14%;
    right: 0;
    bottom: 36%;
  }

  .fog i:nth-child(3) {
    left: 6%;
    right: 10%;
    bottom: 72%;
  }
`
