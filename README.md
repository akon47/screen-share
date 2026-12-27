# [Screen Share](https://screenshare.kimhwan.com)

<p>

  <img src="https://counter.kimhwan.com/?key=github-akon47-screen-share" />
  <img alt="GitHub" src="https://img.shields.io/github/license/akon47/screen-share">
  <img alt="GitHub starts" src="https://img.shields.io/github/stars/akon47/screen-share">
</p>

A browser-based screen sharing service. Start sharing your screen in one click and let others watch live — no installs, no plugins. Streaming runs peer-to-peer over WebRTC, with a signaling server only used to connect peers.

![A shared screen with chat on a PC](docs/pc.png)

<p align="center">
  <img alt="Watching on a phone" src="docs/phone.png" height="480">
  &nbsp;
  <img alt="Watching on a tablet in the dark theme" src="docs/tablet.png" height="480">
</p>

## ✨ Features

### Sharing
- **One-click screen sharing** over WebRTC — peer-to-peer, no install required.
- **Host & viewer roles** with support for **multiple simultaneous viewers** on a single host.
- **Public channel directory** — browse and join currently active public rooms, with live viewer counts and a lock/open status badge.
- **Public or private rooms** with an **optional password**.
- **Change screen / pause sharing** on the fly without leaving the room — the room stays alive while you pick a new source.
- **Audio sharing** with mute / unmute controls for both host and viewers.
- **QR code** and **copyable share link** for quickly inviting others.

### Interaction
- **Real-time text chat**.
- **Friendly automatic nicknames** such as *Bold Koala*, shown in each viewer's own language, which can be changed at any time.
- **Emoji reactions** that float over the shared screen for everyone to see.
- **Live host annotations** — draw over your screen with a pen/eraser, color and width selection. Strokes are broadcast to all viewers, replayed for late joiners, and can be cleared at any time.
- **Host moderation** — remove viewers from the room.

### Quality & reliability
- **Connection quality indicator** (good / fair / poor) showing packet loss, RTT and bitrate.
- **Direct (P2P) vs relay (TURN)** connection badge.
- **Adaptive bitrate** — the host automatically tunes per-viewer quality based on the packet loss each viewer reports.
- **Manual quality presets** (Auto / 1080p / 720p / 480p).
- **Automatic reconnection** after a network change or a page reload, with ICE restart, and **TURN fallback** for restrictive networks (mobile / CGNAT).
- **Pinch and double-tap zoom** for reading a large screen on a small one, and **fullscreen** with auto-hiding controls.

### Experience
- **A layout for each device** — phone (upright and sideways), tablet and PC.
- **Works on iPhone and iPad** — watch in Safari without installing anything.
- **Dark / light theme** that follows the device until you choose one.
- **Multilingual UI** — Korean and English.

> Sharing a screen needs a desktop browser (Chrome, Edge, Firefox or Safari). Watching works on phones and tablets too.

## 📃 Usage
- To share your screen, click **Share my screen**, create a room and pick a screen. Send the invite link or let others scan the QR code.
- To watch someone else's screen, open the invite link, or paste it on the first page. You can also pick a room from **Browse public rooms**.

## 🛠️ Tech Stack
- Vue 3 + TypeScript, Vuex, Vue Router, Vue I18n
- WebRTC for peer-to-peer media, SockJS over WebSocket for signaling

## 🔒 Privacy
- Picture and sound go straight from the host to the viewers, encrypted by WebRTC (DTLS-SRTP). Where only a relay (TURN) gets through, it passes on encrypted packets it cannot read.
- Chat, nicknames and the room list pass through the [server](https://github.com/akon47/screen-share-server). A room and its messages are deleted once everybody has left.
- Anyone with the invite link can join, so set a password for anything that is not public. The link never contains the host's rights.
- Room addresses are not reported to analytics.

## 💻 Development
Node.js 18 or later and a running [screen-share-server](https://github.com/akon47/screen-share-server) are needed. The addresses in `.env` belong to the public service, which does not accept other origins, so point your copy at your own server in a file named `.env.local` (it is ignored by git):

```bash
VUE_APP_BASE_URI=http://localhost:8081
VUE_APP_API_BASE_URI=http://localhost:8080
VUE_APP_WEBSOCKET_URI=http://localhost:8080/ws
VUE_APP_GA_ID=
```

```bash
# install dependencies
npm ci

# run the dev server on http://localhost:8081
npm run serve -- --port 8081

# check and build for production (into dist/)
npm run lint -- --no-fix
npm run build

# or build an image that serves it with nginx
docker build -t screen-share .
```

Browsers only allow capturing a screen on `https://` and on `localhost`.

## 💁 Feature Request
- If you have any features you want, please request them on the [issues](https://github.com/akon47/screen-share/issues) with the **Feature Request** label.

## 🎆 Contributing
- This project is an open source project. Anyone can contribute in any way.

## 🐞 Bug Report
- If you find a bug, please report to us posting [issues](https://github.com/akon47/screen-share/issues) on GitHub.
