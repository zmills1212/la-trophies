# LA Trophies

A fan-made player for Stoneda5th and Day3 songs, features included. Songs stream from YouTube through its own embedded player, and belong to their owners.

On a computer, songs play on the page. On a phone they open on YouTube itself, so YouTube Premium members who are signed in there get no ads. The settings menu switches between the two.

- `public/` is the whole site: plain files with no build step. Likes, playlists and history stay in the visitor's browser.
- `public/catalog.json` is the song list, a snapshot from Dec 23, 2026.
- Every push to `main` publishes `public/` to GitHub Pages.

To run it on your computer: `npm install`, then `npm start`, then open http://localhost:4230.
