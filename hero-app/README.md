# bardar — hero (React + Vite)

Light-mode hero section built from the provided spec, re-themed to light and
adapted to bardar's copy/brand. Stack: React + TypeScript + Vite + Tailwind CSS,
with `motion` (animations), `hls.js` (background video streaming), and
`lucide-react` (icons).

## Run

```bash
cd hero-app
npm install
npm run dev
```

Then open the printed local URL (default http://localhost:5173).

Build for production:

```bash
npm run build
npm run preview
```

## Notes

- **Light-mode conversion** of the original dark spec: white background, dark
  (`#0B2417`) text, light video overlay (`bg-white/60`), softened glows, and a
  dark→`#3054ff` gradient headline. Primary CTA uses the `#3054ff` accent fill
  (a white button would vanish on a white background).
- **Background video** still uses the spec's Mux HLS stream + Unsplash poster.
  That clip is dark/abstract; swap `videoSrc`/`posterSrc` in
  `src/components/Hero.tsx` for a lighter or nightlife-appropriate clip when you
  have one.
- **Deploy (Vercel):** set the project's Root Directory to `hero-app` and
  Framework Preset to **Vite**.
