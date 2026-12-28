# Changelog

## v1.5.0

![New in v1.5.0](docs/v150.png)

**Highlights**
- **Tabbed controls**: Four tabs instead of one long page, with what you need live up front. Scroll up in chat and it waits for you.
- **Better chat**: Fewer repeated lines, typos that match their corrections, fuller Spanish, Portuguese and German, and plugin emotes.
- **Steadier**: No more crash on a bad address or runaway ffmpeg. Long streams stay fast, and Twitch chat reconnects itself.
- **Safer**: Other websites and devices cannot drive StreamSim, and exports leave out your API key.

**New**
- Controls are grouped into four tabs instead of one long page.
- Scroll up in chat to read; it holds still and shows how many messages you missed.
- Chat avoids repeating a recent line, and typo corrections now follow an actual typo.
- Spanish, Portuguese and German have about four times as many lines and are used most of the time, with matching usernames.
- Plugin emotes are used by the crowd, and plugins can be removed.
- Followers carry over between streams. Your crowd list can be edited after saving.
- Twitch chat reconnects by itself.

**Fixed**
- The overlay's "AI SIMULATED CHAT" label was hidden. It shows again.
- The mic listener re-sent everything you had said so far with each new sentence.
- Without ffmpeg, the server started more and more ffmpeg processes until the PC choked. The app now says ffmpeg is missing.
- A malformed web address could crash the server.
- Docker: the web page could not be reached.
- Banned trolls kept chatting; sub-only mode let non-subs in; "0 viewers" still chatted.
- Long streams slowed down as the crowd grew without limit.
- Recaps counted messages from earlier streams. Uptime ran while offline.
- Overlay, dock and phone page froze after a server restart.
- Facecam reactions fired on gameplay ("streamer left??") when no camera was in use.
- Several settings were not remembered: viewer count, OCR, facecam, performance mode, coach.
- `./start.sh` was not executable; the release zip was missing the desktop app and plugins.
- The Gemini preset pointed to a model that Google has shut down.

**Safer**
- OBS ingest really listens on this PC only, as the README said.
- Other websites can no longer post to StreamSim or trigger an update.
- The AI proxy and updater are off limits to other devices on your network.
- The phone QR code is drawn locally; its link, which contains your control token, no longer goes to a QR website.
- Settings exports leave out your API key.
- hls.js is bundled, so the OBS preview works offline.

## v1.4.2
![New in v1.4.2](docs/v142.png)

## v1.4.1
![New in v1.4.1](docs/v141.png)

## v1.4.0
![New in v1.4.0](docs/v140.png)

## v1.3.0
![New in v1.3.0](docs/v130.png)
