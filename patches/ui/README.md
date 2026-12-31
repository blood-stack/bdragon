# UI patches

`scripts/vendor` applies these in name order to a fresh copy of Blood v0.0.22's packages.

- `dragout.patch`, `scale.patch`: copied unchanged from bond.
- `dragwait.patch`: `bdragon -x` exits after a drop, so wait up to 3 s for `XdndFinished` and count
  only that as success. Exiting sooner could take the file list away while the target still reads it.
