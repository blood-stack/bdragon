# bdragon

A popup that shows the full picture and lets you drag it into any app. It replaces `dragon -x`
and is written in [Blood](https://github.com/anomalyco/blood).

![bdragon showing a generated picture](assets/popup.png)

```text
bdragon [-x|--and-exit] [--] FILE...
```

- Drag from anywhere in the popup. One drag carries every file, in order.
- Left and Right browse the files. Escape or `q` closes the popup.
- `-x` closes it after one completed drop. A refused drop leaves it open.
- The picture takes at most 60% of the monitor, uncropped, and phone photos are turned upright.
- JPEG, PNG, WebP, GIF and BMP show as pictures. Folders and other files show a name card.

## Build

Needs Blood 0.0.25, Clang 19, `wgpu-native` in `~/.local/share/wgpu-native`, and a Blood checkout
holding tag v0.0.22 (`BLOOD_SRC`).

```bash
scripts/build            # installs ~/.local/bin/bdragon
scripts/smoke            # six checks on private displays; last line: PASS smoke 6 checks
```

## How it works

| Part | Where |
|---|---|
| Arguments, labels, sizing, EXIF rotation | `core/` |
| Decoding with Blood's `pkg/image` | `app/load.blood` |
| Window, keys and drag start on `pkg/ui` | `app/window.blood` |
| X11 drag source, from [bond](https://github.com/Kevin-Mok/bond) | `patches/ui/dragout.patch`, `dragwait.patch` |

## Limits

- X11 only. HEIC and video show a name card.
- Start-up is slower than dragon: Vulkan setup comes before the first frame. On 2026-12-31, with the
  machine at load 70 to 78, a small picture took 0.9 to 1.6 s against dragon's 0.4 to 0.5 s (one 2.2 s
  outlier), and a 12 MP JPEG took 2.4 to 3.8 s. Not yet measured on an idle machine.
- No picture follows the pointer during a drag.
