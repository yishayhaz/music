# Music

Run `npm ci` at the workspace root. Use a separate terminal for each Next.js app:

- `npm run dev` — [Music](http://localhost:3000) (Practice and Storm) in `apps/music`.
- `npm run dev:melodle` — [Melodle](http://localhost:3001) (blank page) in `apps/melodle`.

`packages/components` exports `@music/components/piano` and `@music/components/sheet-music`.
Both apps link their `public` directory to the root `public` directory. Edit `public/melodies.json`
and `public/audio/piano/` there.
