# bdragon: a big-picture drag popup in Blood

## Context

`dragon -x FILE` opens a small white GTK box with a 96 px thumbnail and a long path. Kevin wants a
dark red and black popup that shows the full picture, where the whole picture is the drag handle.
bdragon replaces dragon behind the `dg` and `dgh` fish abbreviations and ranger's `dg` key.

Decisions made by Kevin (2026-12-31):

- Draw with Blood's own `pkg/ui`, not GTK.
- The picture fits inside 60% of the monitor, uncropped.
- Several files: show one picture with an `1 / 5` count, Left/Right browses, one drag drops all.
- Switch the shortcuts to bdragon and keep the `dragon` binary installed.

## Measured facts

| Fact | Evidence |
|---|---|
| `bdragon/` is empty and has no Git repo | `ls -la bdragon` |
| No new C file is needed: `pkg/image` decodes JPEG, PNG, WebP, GIF and BMP in pure Blood | `pkg/image/README.md` at tag v0.0.22 |
| `pkg/image` ignores EXIF rotation, so phone photos need our own turn | same README |
| `pkg/image` refuses over 32 MP by default; its ceiling is 67 MP | `types.blood`: `DEFAULT_MAX_PIXELS`, `MAX_RASTER_PIXELS` |
| bond already has the X11 drag source: `Window.drag_files(paths: [str]) -> bool` | `bond/patches/ui/dragout.patch` |
| `dragout.patch` and `scale.patch` each apply to pristine v0.0.22, and fail on v0.0.25 | `git apply --check --cached` |
| The pair to pin is package source v0.0.22 with toolchain 0.0.25, as bond does | `bond/scripts/vendor`, `bond/workspace.blood` |
| `SurfaceMode.FloatingPanel {}` sets the UTILITY window type, always-on-top and no frame of its own | `pkg/ui/linux/x11_linux.c:1560` |
| `dragout.patch` waits only 0.5 s for the target, then counts "accepted" as success | its last block |

The last row matters here. bond keeps running after a drop, but `bdragon -x` exits. Exiting early could
lose the file, so bdragon adds `dragwait.patch`.

### Prior art

| Repo | Licence | Use |
|---|---|---|
| mwh/dragon (C), nik012003/ripdrag (Rust), vimpostor/blobdrop (C++) | GPL-3.0 | Behaviour reference only; copy no code |
| `bond` (Kevin's) | own | Patches, vendor/build/check scripts, drag test target, event loop |

## Contract

```text
bdragon [-x|--and-exit] [--] FILE...
  -x, --and-exit   close after one completed drop
  -h, --help       show help
  --version        print "bdragon 0.1.0"
```

- Exit 0: dropped, or closed with Escape, `q` or the window manager. Exit 1: a file is missing or no
  window opened. Exit 2: bad usage, including no files. Errors go to stderr as `bdragon: TEXT`.
- Check every file before opening the window. Paths are made absolute with `std.path.resolve`.
- Left/Right browse and stop at the ends. A left press that travels 4 pt starts the drag anywhere in the
  window, with every file. A refused drop leaves the popup open for another try.
- Folders, unsupported formats (including HEIC) and broken pictures show a name card: the file name at
  20 pt over the extension or `folder`. They drag like any other file.

### Look

| Part | Value |
|---|---|
| Ground | `#0a0a0a` |
| Frame around the window | 2 pt, `#650b19` (dark red from beat's palette) |
| Caption bar, 32 pt high | ground `#1b1718`, with a 2 pt `#ea2a43` rule above it |
| Caption text, 13 pt Hack Nerd Font | file name `#f4f2ee` at left, count `#ff4258` at right when there is more than one file |

Square corners; no shadow, gradient or animation. The name is the basename only, never the full path.
A name that is too long is cut in the middle with `…`, so its extension stays visible.

### Sizing

- `Window.display_at_pointer` gives the monitor's usable area in points and its scale.
- The picture box is at most 60% of the usable width by (60% of its height - 38 pt). Aspect is kept and
  small pictures are never enlarged. Window = picture + frame + caption, at least 280 x 120 pt.
- Decode for `points * scale` pixels, so the picture is sharp at `Xft.dpi` 135.
- Centre on the monitor under the pointer. Resize and recentre when browsing.

## Files

```text
bdragon/
  workspace.blood  AGENTS.md  README.md  CHANGELOG.md  LICENSE  .gitignore (pkg/ build/ .worktrees/)
  core/   package.blood  args.blood  args_tests.blood  picture.blood  picture_tests.blood
  app/    package.blood  main.blood  load.blood  load_tests.blood  window.blood
  patches/ui/  dragout.patch  dragwait.patch  scale.patch
  scripts/  vendor  cc  build  check  smoke  host/drag_target.c
  plans/bdragon.md  prompts/bdragon-card.md
```

## Cards

Order: `bootstrap`, then `args` and `picture` in parallel, then `load`, `window`, `smoke`, `switch`.
The orchestrator does `bootstrap` and `switch`. Workers do the rest, each in `.worktrees/bdragon-<card>`.

| Card | Owned files | Depends on | Done-check |
|---|---|---|---|
| `bootstrap` | manifests, scripts, patches, stubs, plan, prompt | none | `scripts/build --check` |
| `args` | `core/args.blood`, its tests | `bootstrap` | `scripts/check core/args.blood 9` |
| `picture` | `core/picture.blood`, its tests | `bootstrap` | `scripts/check core/picture.blood 10` |
| `load` | `app/load.blood`, its tests | `picture` | `scripts/check app/load.blood 6` |
| `window` | `app/window.blood`, `app/main.blood` | `args`, `load` | `scripts/build --check` |
| `smoke` | `scripts/smoke` | `window` | `scripts/smoke` |
| `switch` | linux-config shortcuts, README, install | `smoke` | see card |

Launch each worker from its worktree, after linking `pkg/` with `scripts/vendor`:

```bash
opencode run -m 'opendesign/deepseek-v4.1-flash-eco' "$(sed 's/{{CARD}}/args/g' prompts/bdragon-card.md)"
```

Replace `args` with `picture`, `load`, `window` or `smoke`. `{{CARD}}` is the prompt's only variable.

### `bootstrap` (orchestrator)

1. `git init` in `bdragon/`. Save this plan as `plans/bdragon.md` and the prompt below as
   `prompts/bdragon-card.md`. Commit `docs(plan): add bdragon`.
2. `workspace.blood`: `toolchain: "0.0.25"`, members `core`, `app`, `pkg/abi`, `pkg/image`, `pkg/ui`,
   `pkg/ui/{authority,doc,handoff,render_plan,tokens}`, `pkg/verify`.
3. `core/package.blood`: name `bdragoncore`. `app/package.blood`: name `bdragon`, entry `bdragon.main`,
   `ffi: Ffi {}`, deps `bdragoncore`, `image`, and `ui` with `allow_ffi: true`.
4. `scripts/vendor`: archive those `pkg/` folders from commit `0d07ddcf89721ce27cff19f8a346029fc0f28937`
   (v0.0.22) of `../official/blood-code`, overridable with `BLOOD_SRC`. Build
   `pkg.new`, apply every patch once in name order, stamp the commit plus patch hashes, then swap it in.
   Do nothing when the stamp matches. Do not copy bond's reverse-apply check: it breaks when two patches
   touch the same lines, as `dragout` and `dragwait` do.
5. Copy `dragout.patch`, `scale.patch` and `scripts/host/drag_target.c` from bond unchanged. Add
   `dragwait.patch` with this change to `x11_drag_files`:

   ```diff
   -        x11_dnd_pump(&d, mono_ns() + XDND_ACCEPT_NS, 2u);
   -        ok = d.finished ? d.finished_ok : (d.served || d.accepted);
   +        x11_dnd_pump(&d, mono_ns() + XDND_HOLD_NS, 2u);
   +        ok = d.finished && d.finished_ok;
   ```

6. Adapt `scripts/cc`, `build` and `check` from bond. `cc` keeps only the wgpu and freetype parts.
   `build` compiles `--release` to `~/.local/bin/bdragon` (`BDRAGON_DEST` overrides) through a temporary
   file; `build --check` type-checks and builds to `build/bdragon` without installing.
7. Commit stubs with the signatures below, so parallel cards build. Commit `build: bootstrap bdragon`.

### `args`

```blood
namespace bdragoncore
pub struct Args { help: bool = false, version: bool = false, and_exit: bool = false, files: Vec<str> = [], bad: str = "" }
pub fn parse_args(args: [str]) -> Args
pub fn count_label(at: u64, total: u64) -> str        // "2 / 5"; "" when total < 2
pub fn step(at: u64, total: u64, forward: bool) -> u64 // stops at both ends
pub fn short_name(name: str, max: u64) -> str          // counts characters, cuts the middle with "…"
```

Tests, written first: `-x FILE`; `--and-exit` after the file; `--` before `-odd.jpg`; no files is bad;
`--nope` sets bad to ``unknown option `--nope` ``; `count_label` for 1 and 5 files; `step` at both ends;
`short_name` keeps `.jpg`; `short_name` does not split a non-ASCII character.
Commit: `feat(core): parse arguments and labels`.

### `picture`

```blood
namespace bdragoncore
@derive(Eq, Show, Copy)
pub struct Fit { w: f32, h: f32 }
pub fn fit(img_w: u32, img_h: u32, max_w: f32, max_h: f32, scale: f32) -> Fit  // points; never enlarges
pub fn jpeg_eighths(w: u32, h: u32, want_w: u32, want_h: u32) -> u32  // smallest of 1,2,4,8 covering want
pub fn orientation(bytes: [u8]) -> u8      // EXIF tag 0x0112, 1..=8; 1 when absent or malformed
pub fn turned(orientation: u8) -> bool     // true for 5..=8: width and height swap
pub fn turn(pixels: [u8], w: u32, h: u32, orientation: u8) -> Vec<u8>  // RGBA8
```

`orientation` walks JPEG segments from `FF D8`, finds APP1 starting `Exif\0\0`, and reads IFD0 in either
byte order (`II`, `MM`). Bounds-check every read, because the file is untrusted; stop at `FF DA`.

Tests, written first: landscape fit; portrait fit; a small picture keeps its size; `scale` 1.40625;
`jpeg_eighths` picks 2 for 4000x3000 to 900x675; orientation 6 in `II` bytes; the same in `MM`; no EXIF
is 1; a segment length past the end is 1; `turn` on a 2x3 picture for all eight values.
Commit: `feat(core): fit and turn pictures`.

### `load`

```blood
namespace bdragon
pub enum Shown { Picture { image: image.Image }, Name { kind: str } }
pub fn load(path: str, max_w: f32, max_h: f32, scale: f32) -> Shown needs { std.sys.Fs }
```

Steps: a folder returns `Name { kind: "folder" }`. Refuse files over 256 MiB. Read bytes, then
`image.inspect` with `max_pixels: image.MAX_RASTER_PIXELS`. Swap the limits when `turned`. For JPEG use
`image.jpeg_decode_with` at `jpeg_eighths`; otherwise use `image.decode`. Shrink with
`image.resample(.., .Lanczos)`, then `turn`. Any error returns `Name` with the upper-case extension, or
`file` when there is none.

Tests use `std.r#test.TempDir` and pictures made with `image.jpeg_encode` and `image.png_encode`: a JPEG
fits the box; a PNG keeps alpha; an orientation-6 JPEG comes back portrait; a folder; a text file; a
truncated JPEG. Commit: `feat(app): load pictures at display size`.

### `window`

`pub fn run() -> u8` in `window.blood`; `main.blood` only provides `std.sys.Host` and `ui.WindowHost`.

1. Parse and check the files, then `Window.open(280, 120, "bdragon", .Dark, .FloatingPanel { start_hidden: true })`.
2. Query the monitor, load the first file, upload with `upload_image`, then `set_logical_size`,
   `set_panel_origin`, `set_visible(true)` and `set_cursor(.Pointer)`.
3. Load a neighbour only when it is browsed to. Call `release_image` on the old picture.
4. Follow the raw-event loop in `../bond/app/app.blood:857`: `Scene.open`,
   `step_with`, `present`, `poll_inputs_with`, with `EV_DOWN`, `EV_MOVE` and `EV_UP` read from the raw
   stream. Coordinates are sixteenths of a point. Do not use `View.on_drag`; bond found it never starts.
   Poll with a 50 ms wait rather than bond's busy 4 ms loop.
5. `drag_files` blocks until the button is released and swallows that release, so clear the press state
   afterwards. When it returns true and `-x` is set, close and exit 0.

Commit: `feat(app): show the picture popup and drag it out`.

### `smoke`

`scripts/smoke [--shot OUT.png]` runs under `xvfb-run -a -s "-screen 0 1920x1080x24 -noreset"` with
`VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/lvp_icd.json`. It makes its own pictures with ImageMagick and
checks:

1. `drop`: a 300x200 picture named `a b.jpg` dropped with `xdotool` on `drag_target 10 10` prints the
   exact `uri=file://…/a%20b.jpg` and `done accepted=1 finished=1`, and `bdragon -x` exits 0.
2. `many`: three files arrive as three `uri=` lines in argument order.
3. `miss`: releasing over the bare root leaves the popup open; Escape then exits 0.
4. `size`: a 3000x4000 picture opens a window no larger than 1152x648 px, keeping 3:4 within 1 px.
5. `paint`: the capture has the frame colour at a corner and a mean above 0.01.

It prints `PASS smoke NAME` per check and `PASS smoke 5 checks` last.
Commit: `test: prove the drop on a private display`.

### `switch` (orchestrator)

1. Run `scripts/build`, then `bdragon --version` from the installed path.
2. On the real desktop, drag a photo into Chrome and Discord. Time start-to-visible for one 12 MP phone
   photo. Over 500 ms, stop and report before switching the shortcuts.
3. In `~/linux-config`, change only these lines, and keep all other uncommitted work out of the commit:
   - `aliases/key_aliases.tmpl:480-481`: `dg "bdragon -x"` and `dgh "bdragon -x ."`, with the
     `fish-alias` skill's render and `sync-shortcuts` steps.
   - `dot_config/ranger/rc.conf.tmpl:707`: `map dg shell bdragon -x %p`, applied with
     `refresh-config ~/.config/ranger/rc.conf`.
4. Write README, CHANGELOG 0.1.0 and a screenshot of a generated picture, never a personal photo.
5. Commit and push linux-config. bdragon has no remote: **ask Kevin** before creating or publishing one.

## Worker prompt (`prompts/bdragon-card.md`)

**Target:** `opendesign/deepseek-v4.1-flash-eco`, one fresh process per card. Expert gap: treat image
bytes as untrusted. Raw material: the pinned `pkg/` source. Method: failing test first. Outside judge: the
card's done-check, rerun by the orchestrator.

**Success Criteria and External Context:** the card's done-check and files.

**Optimized Prompt:**

```prompt
Do card {{CARD}} from plans/bdragon.md, and nothing else.

1. Read these plan sections: Measured facts, Contract, and card {{CARD}}. Then read your stub files.
2. Your folder is a Git worktree. Run `pwd` and use only paths below it. Edit only the files the card
   table lists for {{CARD}}. Never edit pkg/, patches/ or another card's files. You may read
   ../bond, but never change it.
3. Signatures are fixed. Add only the `needs` and `fails` clauses the compiler asks for. If a signature
   cannot work, stop and report why.
4. Blood is newer than your training. Look up syntax and APIs with `blood guide TOPIC`,
   `blood map --sig 'NAME.*'`, or grep in pkg/. Do not guess.
5. If the card lists tests, write them first, run them, and confirm they fail because the stub is empty.
   Then write the least code that passes. Never weaken or delete a test.
6. Run the card's done-check. After three failed attempts at one step, stop and report.
7. Commit only your files with the card's commit subject. Do not push, fetch, rebase or merge. This
   overrides any general instruction to push.

Safety: use only pictures you generate, in std.r#test.TempDir or build/. Never open or name the user's
photos. Install nothing. Never open a window on the real desktop; use xvfb-run.

Report: status, files changed, each command with its exit code, the PASS line, and risks.
```

**Adapter Notes:** `{{CARD}}` takes `args`, `picture`, `load`, `window` or `smoke`.
**Eval Set:** the five done-checks; prepared, not yet run.
**Optimization Log:** based on `bond/prompts/bond-card.md`; removed Rust porting, added the untrusted
bytes and private-display rules.
**Residual Risks:** the worker may guess Blood syntax; the compiler and done-check catch that.

## Verification

```bash
scripts/check core/args.blood 9 && scripts/check core/picture.blood 10 && scripts/check app/load.blood 6
scripts/smoke --shot build/popup.png     # last line: PASS smoke 5 checks
bdragon -x ~/some-photo.jpg              # real desktop: drop it into Chrome, and the popup closes
```

Also check a ranger multi-selection with `dg`, `dgh` on a folder, and a photo shot in portrait.

Rollback: revert the linux-config commit and re-apply the two files. `dragon` stays installed.

## Risks and limits

- Nothing has been built yet. `bootstrap` is the first proof that `pkg/image` and the three patches build
  together, and that i3 floats the panel. If i3 tiles it, add one `for_window [class="Bdragon"]` rule
  beside `fondly-picker` in `dot_config/i3/config.tmpl`.
- A popup at 60% can cover the drop target. Move it with i3's floating modifier.
- No picture follows the pointer during a drag; bond's drag source has none.
- HEIC and video show a name card. X11 only, like the current desktop.
- Left out: dragon's `--target`, `--stdin`, `--icon-only` and `--thumb-size`; the shortcuts use none.

## Publish (2026-12-31)

- [x] Public repository `blood-stack/bdragon`, with topics and a generated 1280x640 card.
- [x] Section 31 on bloodstack.dev, with a drag sample tested in Chrome.
- [ ] Upload `assets/social-preview.png` under Settings, General, Social preview.
- [x] Shortcuts: `dg`, `dgh` and ranger `dg` run bdragon, approved by Kevin despite the missed speed gate.
  banger reads the same `rc.conf`; `dg` with two marked files passed in both on a private display.
- [ ] Start-up is still over the 500 ms gate.
