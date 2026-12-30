# FugazzFuckFaces: The Game

A 3D browser game starring James and seven friends.

**Play:** https://nyc-fugazz.github.io/the-crew-game/

- [DESIGN.md](DESIGN.md): how the game works
- [DECISIONS.md](DECISIONS.md): changes to the original plan, and why
- [PROGRESS.md](PROGRESS.md): what is finished and what is next

The game asks for a password once per device. Characters and portraits are stored encrypted, so they need it too.
Their unlocked originals live in a git-ignored `private/` folder; after changing one, run `node tools/lock.mjs`.
Run locally with `npm install` then `npm run dev`. Pushing to `main` publishes the site.
