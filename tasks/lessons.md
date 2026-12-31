# Lessons

- 2026-12-31: An X11 test client must do a round trip before `xcb_disconnect`. The server can drop a
  closing client before it reads the last message, so `drag_target.c` sometimes lost `XdndFinished`.
- 2026-12-31: `View.text` measured Hack Nerd Font too short and cut the caption. Use `View.text_box`
  with a width computed from the mono advance.
- 2026-12-31: Printable keys arrive as `EV_TEXT` with the character in `b`, not as `EV_KEY`.
