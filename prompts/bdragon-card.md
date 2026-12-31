Do card {{CARD}} from plans/bdragon.md, and nothing else.

1. Read these plan sections: Measured facts, Contract, and card {{CARD}}. Then read your stub files.
2. Your folder is a Git worktree. Run `pwd` and use only paths below it. Edit only the files the card
   table lists for {{CARD}}. Never edit pkg/, patches/ or another card's files. You may read
   /home/kevin/coding/blood/bond, but never change it.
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
