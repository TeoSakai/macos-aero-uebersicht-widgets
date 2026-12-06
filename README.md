# macOS Aero Widgets for Übersicht

A set of glassy, Frutiger Aero-inspired desktop widgets for macOS, built for [Übersicht](https://github.com/felixhageloh/uebersicht).

| Widget | Description |
|---|---|
| **AeroClock** | A floating circular glass clock with tick marks, hour/minute/second hands and rising bubbles |
| **AeroPlayer** | An iPod-style "Now Playing" widget with a circular click wheel |
| **AeroGallery** | A square photo-library shortcut with the Windows XP "Bliss" cover; click to open Photos |

## Requirements

- macOS 14 or later
- [Übersicht](https://github.com/felixhageloh/uebersicht)

```bash
brew install --cask ubersicht
```

- The player widget also requires [nowplaying-cli](https://github.com/kirtan-shah/nowplaying-cli):

```bash
brew install nowplaying-cli
```

## Installation

```bash
git clone https://github.com/TeoSakai/macos-aero-uebersicht-widgets.git
cp -R macos-aero-uebersicht-widgets/Aero*.widget \
  "$HOME/Library/Application Support/Übersicht/widgets/"
```

Alternatively, copy the `.widget` folders into Übersicht's widget directory (menu bar icon → Open Widgets Folder). They load automatically.

## Usage

All three widgets support:

- **Drag** to move
- **Scroll wheel** to scale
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

### AeroGallery

Click to open the macOS Photos app. The cover is an embedded Windows XP "Bliss" image for personal use only. Bliss is copyright Microsoft / Charles O'Rear.

## Notes

- The widgets make no external network requests and include no telemetry.
- AeroPlayer reads media metadata locally through `nowplaying-cli`.
- Widget position and scale are stored in the Übersicht WebView's localStorage.
