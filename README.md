# Saravanan S – Portfolio

React + TypeScript + Tailwind CSS (Vite).

    npm install
    npm run dev      # local preview
    npm run build    # production build in /dist

Before deploying:
1. Put your resume PDF at `public/Saravanan_S_Resume.pdf`.
2. Add your email, LinkedIn and GitHub URLs in `src/data/profile.ts`.
3. Add repository URLs to the `showcase` entries (`github:`) once you have them.
4. Review the project descriptions in `src/data/profile.ts` and edit them to match your real work.

The hero video is `public/hero.mp4` (your original file, unmodified).

## Solar System background (src/space/)

A Three.js / React Three Fiber scene sits behind the whole page (lazy-loaded, so first paint is unaffected).

- `SPEED` in `src/space/config.ts` is the global animation speed (set to 1.5).
- Planet sizes, orbits, colours and tooltip text are in `src/space/planets.ts`.
- Section links (`#projects`, `#contact`...) play a space-warp transition automatically; no component changes needed.
- With `prefers-reduced-motion`, the scene is a static frame and links use normal browser scrolling.
- To remove the effect, delete the `SpaceBackground` lines in `src/App.tsx`.
