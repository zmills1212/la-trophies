# Trophy Talk

A fan-made player for Stoneda5th and Day3 songs, features included. Songs stream from YouTube through its own embedded player, and belong to their owners.

On a computer, songs play on the page. On a phone they open on YouTube itself, so YouTube Premium members who are signed in there get no ads. The settings menu switches between the two.

- `public/` is the whole site: plain files with no build step. Playlists and history stay in the visitor's browser.
- `public/catalog.json` is the song list. `updater/update.py` adds new songs and refreshes view counts every Tuesday and Friday, through the "Update songs" workflow on GitHub.
- The updater only adds songs it is sure about. Ones it isn't sure about are listed under `skipped` in `updater/state.json`. If something looks wrong, it changes nothing and the workflow fails.
- Every push to `main` publishes `public/` to GitHub Pages.

To run it on your computer: `npm install`, then `npm start`, then open http://localhost:4230.
