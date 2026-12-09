# macOS Aero Widgets for Übersicht

A set of glassy, Frutiger Aero-inspired desktop widgets for macOS, built for [Übersicht](https://github.com/felixhageloh/uebersicht).

| Widget | Description |
|---|---|
| **AeroClock** | A floating circular glass clock with tick marks, hour/minute/second hands and rising bubbles |
| **AeroPlayer** | An iPod-style "Now Playing" widget with a circular click wheel |
| **AeroWeather** | A frosted-glass weather card with current conditions, air quality (AQI) and a 3-day forecast |
| **AeroGallery** | A square photo-library shortcut with the Windows XP "Bliss" cover; click to open Photos |
| **AeroGitHub** | A dark-glass GitHub card with a contribution heatmap and recent public activity |

## Requirements

- macOS 14 or later
- [Übersicht](https://github.com/felixhageloh/uebersicht)

```bash
brew install --cask ubersicht
```

- The player widget requires [nowplaying-cli](https://github.com/kirtan-shah/nowplaying-cli):

```bash
brew install nowplaying-cli
```

- The GitHub widget requires the [GitHub CLI](https://cli.github.com), logged in to your account:

```bash
brew install gh
gh auth login
```

Weather and air-quality data come from [Open-Meteo](https://open-meteo.com) and need no API key.

## Installation

```bash
git clone https://github.com/TeoSakai/macos-aero-uebersicht-widgets.git
cp -R macos-aero-uebersicht-widgets/Aero*.widget \
  "$HOME/Library/Application Support/Übersicht/widgets/"
```

Alternatively, copy the `.widget` folders into Übersicht's widget directory (menu bar icon → Open Widgets Folder). They load automatically.

## Usage

All widgets support:

- **Drag** to move
- **Scroll wheel** to scale
- **Drag the bottom-right grip** to scale (AeroWeather / AeroGitHub)
- **Right-click** to reset position and scale

Position and scale are remembered across restarts.

### AeroClock

A standalone circular glass clock that floats on the desktop.

### AeroPlayer

Reads the system's current Now Playing information (title, artist and artwork; falls back to a music note when no artwork is available), displays playback progress, and provides controls through the click wheel:

| Area | Action |
|---|---|
| Center button / bottom | Play / pause |
| Left / right | Previous / next track |
| Top (MENU) | Refresh now-playing info |

Clickable controls require granting Übersicht Accessibility access:

> System Settings → Privacy & Security → Accessibility → enable Übersicht

### AeroWeather

A frosted-glass card showing:

- Current temperature, condition, feels-like temperature and daily high/low
- Humidity and wind speed
- Air quality (US AQI) with color-coded level: Good / Moderate / Unhealthy for Sensitive Groups / Unhealthy / Very Unhealthy / Hazardous
- A 3-day forecast

Click the city name to open the city menu. It includes a built-in list (Chengdu, Deyang, Chongqing, Beijing, Shanghai, Guangzhou, Shenzhen, Hangzhou, Xi'an, Wuhan) and an **Auto Locate** option.

Auto Locate asks macOS Location Services first, reverse-geocodes the coordinates into a city name, and falls back to IP geolocation. IP geolocation can be imprecise on mobile networks, so a manual choice is always available.

The city list is defined in the `CITIES` array at the top of `AeroWeather.widget/index.jsx` and is easy to extend.

Data refreshes every 15 minutes and is cached locally.

### AeroGallery

Click to open the macOS Photos app. The cover is an embedded Windows XP "Bliss" image for personal use only. Bliss is copyright Microsoft / Charles O'Rear.

### AeroGitHub

A dark-glass card showing:

- Total contributions over the past year
- A contribution heatmap for the last 26 weeks
- Recent public activity (pushes, repository creation, stars, PRs, issues, releases)

Set your username at the top of `AeroGitHub.widget/index.jsx`:

```js
const USER = 'TeoSakai'
```

It reads data through the local `gh` CLI session, so run `gh auth login` first. Data refreshes every 15 minutes and is cached locally.

## Notes

- The widgets make no external requests except the weather/AQI endpoints (Open-Meteo) and GitHub (via `gh`).
- No telemetry.
- AeroPlayer reads media metadata locally through `nowplaying-cli`.
- Widget position and scale are stored in the Übersicht WebView's localStorage.
