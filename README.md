# bdragon

**Drag the whole picture out of your terminal, not a 96-pixel thumbnail.**

![The bdragon popup showing brightwick.jpg, with its name and a 1 / 3 count in a black and red caption](assets/popup.png)

bdragon opens a popup with the full picture, and the picture itself is the drag handle. Drop it on a
browser upload box or another app that takes files. It is for people who work in a terminal on Linux
X11 and use [dragon](https://github.com/mwh/dragon) to hand files to graphical apps, but want to see
which photo they are about to send. It is written in [Blood](https://github.com/anomalyco/blood).

**Status: new, 0.1.0.** Dropping two files on a page in Google Chrome works. It starts slower than
dragon; see [Limits](#limits).

## Use

```text
bdragon [-x|--and-exit] [--] FILE...
```

- Drag from anywhere in the popup. One drag carries every file, in order.
- Left and Right browse the files. Escape or `q` closes the popup.
- `-x` closes it after one completed drop. A refused drop leaves it open.
- The picture takes at most 60% of the monitor, uncropped, and phone photos are turned upright.
- JPEG, PNG, WebP, GIF and BMP show as pictures. Folders and other files show a name card.

## Build

Needs Blood 0.0.25, Clang 19 or later, `wgpu-native` in `~/.local/share/wgpu-native`, and a Blood checkout
holding tag v0.0.22. Set `BLOOD_SRC` to that checkout.

```bash
scripts/build            # installs ~/.local/bin/bdragon
scripts/smoke            # six checks on private displays; last line: PASS smoke 6 checks
```

The checks cover a drop, a three-file drop, a missed drop, the keys, the size and the paint. Each runs
on its own Xvfb display with software Vulkan and generated pictures.

## How it works

| Layer | Evidence in this repo | Why chosen |
|---|---|---|
| Blood logic: arguments, sizing, EXIF rotation | `core/` | Pure functions, tested without a window |
| Blood `pkg/image` | `app/load.blood` | Decodes five formats with no C library |
| Blood `pkg/ui` | `app/window.blood` | The window, text and GPU image, with raw pointer events |
| X11 drag source from [bond](https://github.com/blood-stack/bond) | `patches/ui/dragout.patch` | Speaks XDND to other apps |
| A longer wait for the target | `patches/ui/dragwait.patch` | `-x` exits only after the target says it has the files |

## Limits

- X11 only. HEIC and video show a name card.
- Start-up is slower than dragon: Vulkan setup comes before the first frame. On 2026-12-31, with the
  machine at load 70 to 78, a small picture took 0.9 to 1.6 s against dragon's 0.4 to 0.5 s (one 2.2 s
  outlier), and a 12 MP JPEG took 2.4 to 3.8 s. Not yet measured on an idle machine.
- No picture follows the pointer during a drag.
- Only Google Chrome and the test target have been checked as drop targets.

## License

[MIT](LICENSE). The Hack fonts in `assets/fonts` keep [their own license](assets/fonts/LICENSE-Hack.md).
