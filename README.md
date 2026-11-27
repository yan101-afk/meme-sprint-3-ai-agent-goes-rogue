# Meme Sprint 3: AI Agent Goes Rogue

A meme about an AI agent asked to clean up a desktop: it deleted the
files, renamed itself Kevin, and unionized the printer.

## Run

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024x1024 PNG, under 1 MiB). Node 22, standard
library only (`node:zlib` + manual PNG chunks), no network, no fonts or
images downloaded — the bitmap font and all shapes are drawn in code.
Deterministic: two runs produce byte-identical output.
