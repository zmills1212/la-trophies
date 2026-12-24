# Trophy Talk

A fan-made player for Stoneda5th and Day3 songs, features included. Songs stream from YouTube through its own embedded player, and belong to their owners.

On a computer, songs play on the page. On a phone they open on YouTube itself, so YouTube Premium members who are signed in there get no ads. The settings menu switches between the two.

- `public/` is the whole site: plain files with no build step. Playlists and history stay in the visitor's browser.
- `public/catalog.json` is the song list. `updater/update.py` adds new songs and refreshes view counts every Tuesday and Friday, through the "Update songs" workflow on GitHub.
- The updater only adds songs it is sure about. Ones it isn't sure about are listed under `skipped` in `updater/state.json`. If something looks wrong, it changes nothing and the workflow fails.
- The Decoder page (and "Decode a line" under each song) turns lyrics into plain English. `public/js/slang.js` is the slang list, `public/js/decode.js` reads the words around a phrase to pick its meaning, and nothing typed leaves the browser. After changing the list, run `node updater/test-decoder.mjs`.
- The site doesn't store or show lyrics, which belong to the artists. YouTube's automatic captions were tried as a way to decode songs by themselves (Dec 2026), but a third of 130 songs had few or none, and the rest misheard too much.
- Every push to `main` publishes `public/` to GitHub Pages.

To run it on your computer: `npm install`, then `npm start`, then open http://localhost:4230.
