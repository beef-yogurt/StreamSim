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
- `public/app.js` — the crowd: personas, 5-minute memory, chat engine,
  sources (RTMP/camera/screen/demo), mic listener, AI brain, platform sync.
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

**Every build, no exceptions:** update the GitHub repo description to match
what the program does now, and update/add README images explaining the new
parts (docs/*.png + demo.gif). A release whose page still describes the old
version is not done.
