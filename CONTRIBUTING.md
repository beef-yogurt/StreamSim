# Contributing to StreamSim

Thanks for helping make the fake crowd feel more real.

## Ground rules

- **Simulated means simulated.** StreamSim is for practice, entertainment, and
  testing overlays. Don't add features that create fake accounts, post to
  Twitch/Kick/YouTube as made-up people, inflate real viewer counts, or remove
  the overlay's "AI SIMULATED CHAT" label. PRs that do will be closed.
- **Local first.** The default experience must work offline with no API key.
  Cloud AI stays optional and bring-your-own-key.
- **No real people's usernames.** The generator mimics naming *patterns*; it
  must never scrape or ship lists of real users' names.

## Project map

- `server.js` — zero-dependency Node server: static UI, OBS RTMP ingest via
  ffmpeg (HLS preview + snapshot), overlay relay, AI proxy, Kick lookup.
- `public/app.js` — the crowd: personas, built-in chat engine,
  sources (RTMP/camera/screen/demo), mic listener, platform sync.
- `public/smart.js` — smart chat: the AI that watches the stream and writes the viewers.
- `public/timers.js` — keeps chat moving while a game covers the window.
- `public/overlay.html` — transparent OBS Browser Source.
- `public/dock.html` — compact OBS dock with chat + controls.
- `public/vendor/` — bundled libraries, so the app works offline.
- `tests/` — headless logic tests and HTTP tests of the real server. Run both
  before every PR: `node tests/memory.test.js && node tests/server.test.js`

## Releases

Bump the version in `server.js`, `public/app.js` and `desktop/package.json`
(the tests fail if they disagree), add a `CHANGELOG.md` entry, commit and push to `main`.
Then on GitHub open **Actions → Release → Run workflow**. It runs the tests,
builds `streamsim-vX.Y.Z.zip`, creates the tag, and publishes it on the Releases
page with the changelog entry as notes. Pushing a `vX.Y.Z` tag does the same.

**Every build, no exceptions:** the GitHub page describes the current version.

- **Pictures** update themselves. After a push that changes the app, the
  *Update pictures* workflow opens StreamSim, retakes every screenshot, rebuilds
  the "New in vX" card from the changelog's Highlights, and commits them.
- **Highlights**: each version's changelog entry needs up to four lines like
  `- **Name**: one or two sentences`.
- **Description**: edit `.github/description.txt` and set the same text on the
  repo (About, gear icon). GitHub does not let workflows change it, so the
  workflow fails with a reminder when the two differ.
