# StreamSim — your own audience

![StreamSim banner](docs/banner.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

**Stream OBS into it. A simulated crowd watches your game, suggests what to do next, and answers you.**

StreamSim is a local program that gives you as many simulated viewers as you
want, with a chat full of personalities who react to what's happening on
stream, talk about you, argue with each other and answer your questions.
Practice streaming, test your overlay, rehearse a launch, or just enjoy the
vibe. It's free and nothing is posted anywhere.

![StreamSim chat in action](docs/demo.gif?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

![StreamSim main window](docs/screenshot.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

![How StreamSim works](docs/how-it-works.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

![New in v1.7.0](docs/v170.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

Older versions are in the [changelog](CHANGELOG.md).

> **Practice, not pretend.** StreamSim is for rehearsing, testing layouts, and
> entertainment. The overlay carries an "AI SIMULATED CHAT" label — keep it
> visible on public streams. It never creates accounts, never posts to
> Twitch/Kick/YouTube, and never inflates real viewer counts. Passing a fake
> chat off as real is fake engagement and will get your channel in trouble.

## Download

Grab the latest zip from the **[Releases page](../../releases)**.

- **Windows:** right-click the zip, choose **Extract All**, then double-click
  `start.bat` in the new folder. Your browser opens in a few seconds. The part
  OBS needs downloads by itself in the background the first time.
- **macOS/Linux:** unzip it and run `./start.sh`. It tells you what to install
  if anything is missing.

Chat is already filing in at http://localhost:8787.

Docker works too: `docker compose up` (ports bound to localhost only).

![Set up in 3 minutes](docs/setup.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

## Feed it your stream

Pick a source on the first screen. Camera, screen and the demo game start in
one click.

![Choosing what to stream](docs/start.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885)

In OBS: **Settings → Stream**

- Service: **Custom…**
- Server: `rtmp://localhost:1935/live`
- Stream key: `stream`

Hit **Start Streaming** — that feed stays on your machine. For the snappiest
preview use an H.264 encoder and keyframe interval 1s (HEVC/AV1 senders:
start the server with `STREAMSIM_TRANSCODE=1`).

Other sources: **OBS Virtual Camera**, **screen/window share**, or the
built-in **Demo scene** to test chat with zero setup.

## The controls

Your stream, your chat, and six buttons. Press one and chat reacts as if they
just saw it. **More** has the rest: polls, chat modes, redeems and chants.
**Settings** covers everything you set once.

![The StreamSim controls with More open](docs/controls.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749)

Shortcuts: `M` mic, `1` big play, `2` fail, `3` funny, `4` raid, `P` pause chat,
`/` talk to chat.

## Smart chat

With smart chat on, Google's free AI watches your stream and plays the viewers:

- They react to what is really on screen: the boss, the menu, your health bar.
- Ask something out loud or in chat and several people answer, not all agreeing.
- They suggest things, backseat, warn you, and are sometimes wrong.
- The same dozen characters come back every stream, and talk to each other.

**Set it up once:** open **Settings → Smart chat**, press **Get a free key**
(it opens [aistudio.google.com/apikey](https://aistudio.google.com/apikey)), sign in
to Google, create an API key and paste it in.

![Setting up smart chat](docs/smart-setup.png?v=170-1798581227-1798581128-1798579388)

- **Your game keeps your PC.** The AI runs on Google's computers. StreamSim
  looks at keyframes only and stops drawing its preview while a game covers it.
- **Free limits.** Google's free plan allows a set number of requests a day.
  StreamSim spreads them over about five hours of streaming and shows how many
  you've used. If they run out, the built-in chat takes over until the next day.
- **Privacy.** While you're live, pictures of your stream and what you say to
  chat go to Google, who may use them to improve its products on the free plan.
  Keep private things off screen.
- **Another AI.** Ollama, LM Studio, OpenAI and OpenRouter work too, under
  **Use a different AI**. One that runs on your PC shares the graphics card
  with your game.

Without it, a built-in chat runs entirely on your PC with no key or account.
The rest of this page describes both.

## What the crowd does

![Chat that actually watches](docs/memory.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

- **Watches for real** — motion, scene changes, dark/bright moments, scene
  color, volume, how long you've been quiet or talking, and **local OCR that
  reads the words on your screen** so chat quotes your menus, scores, and
  titles back at you.
- **Remembers** — big plays, fails, what you said, your questions,
  current topics. Chat calls back to it: *"still thinking about that play a
  couple minutes ago."* A memory panel shows exactly what they're working from.
- **Answers questions** — type in chat or ask out loud (mic listener).
  "Chat, did you see that?" gets answered from memory; "X or Y?" gets a vote.
- **Has regulars** — 220+ persistent personalities with usernames audited to
  match real chat (`mike1998`, `sarah_coffee`, `xcoffeechrisXx`), badges,
  dreams, schedules, and timezones. Regulars are remembered between streams,
  big moments become **channel lore** and running jokes, and you can add your
  own crowd by name.
- **Breathes** — chat lulls and surges, thread replies, typo corrections,
  first-time chatters, clip-it moments, and a viewer count that swells, dips,
  and celebrates milestones.
- **Lives the streamer life** — follows, subs, bits, raids, hype trains,
  chants, polls, predictions, channel-point redeems, chat commands
  (`!lurk`, `!uptime`, `!dream`, …), sound alerts, optional TTS.
- **Scales** — viewer slider from 0 to ~200,000; chat speed and alerts scale
  with it. Chaos slider from wholesome to feral.

![A crowd, not a chat generator](docs/crowd.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

## Practice tools

![Practice like it is real](docs/tools.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

- **Starting-soon countdown** with the impatient waiting room and live surge.
- **Troll drill** — a troll acts up so you can practice the ban hammer.
- **Dead-air coach** — private nudges when you go quiet too long.
- **Question queue** — questions wait above the chat box until you answer.
- **Slow mode / sub-only mode** (chat complains about both), plus an
  **end-stream recap card** you can download and share.
- **Sound-reactive crowd** — beat, burst, drop, and hush patterns when you
  share a screen or window with audio; **facecam reactions** when you laugh, leave, or lock in.
- **Channel page** (`channel.html`) — follower graph, top regulars, channel
  emote, lore, and past-stream recaps saved like VODs.
- **Emote economy + time-of-day crowd** — chat coins your channel emote and
  spams it; morning coffee chat differs from late-night chat.
- **One-click update** from GitHub Releases, **bundled offline OCR**,
  **performance mode** for weak PCs, and in-app **star/download stats**.
- Settings/crowd
  **export & import** (your API key is never in the file), and a downloadable **OBS scene collection** with the
  overlay pre-wired.

![Modes, games and real chat](docs/modes.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

## Game packs, plugins & languages

Pick a **game-aware pack** (FPS, racing, horror, just chatting, music
production, RPG, sports) and chat vocabulary shifts to match. Viewers also
talk by **source** — raid crowds, YouTube-style, Kick-style, and regulars each
have their own flavor. Chat speaks **English, Spanish, Portuguese, or German**.

**Plugins** are single JSON files (chat lines, emotes, accent theme) you
install in-app and share via pull request — see [plugins/](plugins/).

## Mobile companion & desktop app

![Phone remote and OBS dock](docs/remotes.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885)

Start with `STREAMSIM_WEB_BIND=0.0.0.0` and the app shows a QR code: scan it
and your phone becomes a chat + controls companion on your home Wi-Fi
(token-protected). Prefer a real app window? `start-desktop.bat` launches the
Electron desktop wrapper with system tray; `npm run dist` in `desktop/`
builds installers.

## Themes & profile

Twitch, YouTube, Kick, Midnight, and Sunset themes re-skin the whole page, chat, and
overlay. Set your stream title above your name, upload a profile picture, and
tell chat who you are and what your dream is — they'll root for you by name.

![StreamSim themes](docs/themes.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

## OBS overlay & dock

Add a **Browser Source** in OBS:

```
http://localhost:8787/overlay.html?theme=twitch
```

Transparent background, chat only, and a small simulated-chat label. Alerts,
pins and the viewer count stay in the main window. There's also a compact control dock for
OBS: `http://localhost:8787/dock.html` (Docks → Custom Browser Docks).

![StreamSim overlay](docs/overlay.png?v=170-1798581227-1798581128-1798579388-1798447590-1798447223-1798446545-1798440848-1798436202-1798435923-1798435798-1798435749-1798434994-1798434885-1798433958-1798433777-1798433696-1798433653)

## Real chat, synced in

Connect your **Twitch**, **Kick**, or **YouTube** channel and real viewers'
messages appear in StreamSim and the overlay, mixed with the simulated crowd,
who greet real chatters by name. Read-only — no login for Twitch/Kick
(YouTube needs a free Data API key), and StreamSim never posts back.

## Configuration

Environment variables: `STREAMSIM_WEB_PORT` (8787), `STREAMSIM_RTMP_PORT`
(1935), `STREAMSIM_RTMP_BIND` (127.0.0.1 — set `0.0.0.0` only if OBS runs on
another machine on your network), `STREAMSIM_TRANSCODE=1` for HEVC/AV1,
`STREAMSIM_WEB_BIND` (127.0.0.1 — set `0.0.0.0` for the phone companion),
`STREAMSIM_ALLOWED_HOSTS` (extra hostnames, comma-separated, if you open
StreamSim by a custom name).

The server only takes commands from this PC or from someone holding the token
in the phone link, and it ignores requests coming from other websites.

Settings, regulars, and your profile picture are stored only in your browser
on this PC. API keys likewise — they're sent only to the endpoint you pick.

## Development

Zero npm dependencies. `node server.js` runs everything; `node
tests/memory.test.js` and `node tests/server.test.js` run the tests. See
[CONTRIBUTING.md](CONTRIBUTING.md) — including the ground rules that keep
StreamSim simulated-and-labeled. Releases are automated: **Actions →
Release → Run workflow** builds the zip and publishes it on the Releases page.

## License

[MIT](LICENSE). Not affiliated with Twitch, YouTube, or Kick.
