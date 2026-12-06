# Übersicht Aero Widgets

macOS 桌面小组件三件套，玻璃质感 / Frutiger Aero 风格：

| 组件 | 说明 |
|---|---|
| **AeroClock** | 圆形玻璃球时钟，带刻度、时分秒针和气泡动画 |
| **AeroPlayer** | iPod 风格「正在播放」播放器，圆形控制波轮 |
| **AeroGallery** | Windows XP「Bliss」封面的方形图库快捷方式，点击打开「照片」 |

## 依赖

- macOS 14+
- [Übersicht](https://github.com/felixhageloh/uebersicht)

```bash
brew install --cask ubersicht
```

- 播放器需要 [nowplaying-cli](https://github.com/kirtan-shah/nowplaying-cli)

```bash
brew install nowplaying-cli
```

## 安装

```bash
git clone https://github.com/201913125/uebersicht-aero-widgets.git
cp -R uebersicht-aero-widgets/Aero*.widget \
  "$HOME/Library/Application Support/Übersicht/widgets/"
```

或者把仓库里的 `.widget` 文件夹直接复制到 Übersicht 的组件目录（菜单栏图标 → Open Widgets Folder）。

## 使用

三个组件都支持：

- **拖动**：移动位置
- **滚轮**：缩放大小
- **右键**：复位到默认位置和大小

位置与缩放会保存在本地，重启后保持。

### AeroClock

圆形玻璃表盘，单独浮在桌面上。

### AeroPlayer

读取系统当前的「正在播放」信息（标题、艺人、封面；没有封面时显示音符占位）并显示进度和控制。波轮操作：

| 位置 | 功能 |
|---|---|
| 中央按钮 / 下方 | 播放 / 暂停 |
| 左 / 右 | 上一首 / 下一首 |
| 上方 MENU | 刷新播放信息 |

点击控制按钮需要给 Übersicht「辅助功能」权限：

> 系统设置 → 隐私与安全性 → 辅助功能 → 勾选 Übersicht

### AeroGallery

点击打开 macOS「照片」。封面为内嵌的 Windows XP「Bliss」图片，仅供个人使用；Bliss 的版权归 Microsoft / Charles O'Rear 所有。

## 说明

- 组件本身不发起任何外部网络请求，也没有遥测。
- 播放器通过本机的 `nowplaying-cli` 读取媒体信息。
- 组件状态（位置、缩放）保存在 Übersicht WebView 的 localStorage 中。
