# Bodark App

A mobile-first React + Vite + TypeScript PWA with:
- Frost countdown widget for Cincinnati, OH
- Todo list (add, complete, drag-to-reorder)
- localStorage persistence

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

## Frost logic

- If today is on/before **Apr 25**: count down to Apr 25 (same year)
- Else if today is before **Oct 26**: count down to Oct 26 (same year)
- Else: count down to Apr 25 (next year)
