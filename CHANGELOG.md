# Changelog

## v1.7.0

![New in v1.7.0](docs/v170.png)

**Highlights**
- **Smart chat**: Google's free AI watches your stream and plays the viewers. They react to your game, suggest things and backseat.
- **Real answers**: Ask chat something out loud or in text. Several viewers answer, and they don't all agree.
- **Lighter on your PC**: The part that listens to OBS uses about a quarter of the CPU it did, and the preview pauses while a game covers it.
- **Chat keeps moving in-game**: Covering the window with a fullscreen game no longer slows chat, the overlay or the dock down.

**Changed**
- Smart chat has its own page in Settings and one key to paste. Ollama, LM Studio, OpenAI and OpenRouter are under "Use a different AI".
- When the free allowance runs out or the AI can't answer, the built-in chat fills in by itself.
- Changing AI service clears the key, so it's never sent to a different company.
- Reading words on screen runs half as often, and not at all while smart chat is on.

## v1.6.2

![New in v1.6.2](docs/v162.png)

**Highlights**
- **Kick chat works again**: Kick changed its chat key. StreamSim now asks Kick for the current one, so a new key shouldn't break it again.
- **Sunset theme**: A warm orange look for the app, overlay and remotes, by flaviomartil.
- **More real usernames**: Some viewers now have a trailing underscore, like people whose name was taken. Also by flaviomartil.
- **Easier to connect**: Paste a full Twitch, Kick or YouTube link. Kick chat reconnects by itself.

**Fixed**
- Kick emotes showed up as codes instead of names.
- A wrong YouTube key was reported as a video that isn't live.

## v1.6.1

![New in v1.6.1](docs/v161.png)

**Highlights**
- **Starts right away on Windows**: It used to sit on a long download before anything opened. Now the page opens at once.
- **OBS sets itself up**: The one part OBS needs arrives in the background, with progress shown. Camera, screen and the demo work meanwhile.
- **Clear answers**: Running it from inside the zip, or twice, now tells you what to do or just works.

**Fixed**
- start.bat waited on a slow download of about 110 MB before opening anything.
- OBS never worked when StreamSim was started from a game launcher, because ffmpeg was missing there.
- Starting it from inside the zip failed without a useful message.
- A folder name with a parenthesis, like "streamsim (1)", could stop start.bat.
- Old Node.js versions made it crash. It now uses its own copy instead.
- The mic button kept retrying in windows without speech recognition. It now says to use Chrome.

## v1.6.0

![New in v1.6.0](docs/v160.png)

**Highlights**
- **Much simpler**: Your stream, your chat, and six buttons. Everything else waits behind More and Settings.
- **One question to start**: The first screen asks what you're streaming. Camera, screen and the demo game start right away.
- **Settings that make sense**: Six short sections, one at a time. Chat stays visible so you can watch it change.
- **Matching remotes**: The OBS dock, phone remote and channel page share the new look and follow your theme.

**New**
- Polls and predictions show live bars and a countdown above chat.
- A viewer's question waits above the chat box until you mark it done.
- Your stream recap opens as its own card.
- Coach nudges and the troll drill appear over your preview, where only you can see them.
- Keyboard shortcuts for the main buttons.
- A bundled typeface, Archivo, so it looks the same on every PC.

**Fixed**
- End stream now ends the stream. It used to stay LIVE.
- Every message you sent was pinned forever and covered polls. Only questions are pinned now, for a minute, and you can unpin them.
- Chat stopped following new messages when the window was resized.
- On phones and narrow windows, chat was buried under all the settings.
- The OBS dock and phone remote showed 0 viewers until the next update.
- Dark red and blue names were hard to read.
- "Resubbed for 1 months".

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
