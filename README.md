# Blu Lite

Blu Lite is a local-first annotation SPA built with Bun + Vite + Vue.

## Run

```bash
bun install
bun dev
```

## Build

```bash
bun run build
```

## Prepare vocab TSV from `cui_sab_terms.tsv`

```bash
python scripts/prepare_vocab.py --input cui_sab_terms.tsv --output public/data/vocab
```

Then zip each TSV into `*.tsv.zip` in `public/data/vocab`.

## Default vocabulary discovery

Any file in `public/data/vocab` ending with `.tsv.zip` is auto-discovered at build/start and exposed to the app.
