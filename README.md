<p align="center">
  <img src="./src/client/assets/puppies.webp" width="180" alt="Mochi and Cookie playing cards">
</p>

<h1 align="center">PuppyBluff</h1>

<p align="center">
  <a href="https://puppy-bluff-52.feaglewu.chatgpt.site/v1.5/"><img src="./docs/buttons/play-en.svg" alt="Play online" height="34"></a>
  &nbsp;
  <a href="./docs/README.zh-CN.md"><img src="./docs/buttons/zh-CN.svg" alt="简体中文" height="34"></a>
</p>

PuppyBluff is a **bluffing card game for 2–4 players** that runs in a mobile browser. Friends scan a QR code to join the same table, each with a private hand on their own phone. A friend plays three cards face down and claims they’re all kings. Do you play along or call their bluff?

## Project structure

| Path | What it does |
| --- | --- |
| [src/client/](src/client/) | The mobile interface, [Chinese and English text](src/client/i18n.js), illustrations and animations. [net.js](src/client/net.js) handles reconnection, [poll.js](src/client/poll.js) schedules updates and [qr.js](src/client/qr.js) creates invitations. |
| [src/engine.js](src/engine.js) | Solo and multiplayer games share the same rules. The engine deals cards, resolves challenges and gives each player a private view of the table. |
| [src/server/](src/server/) | The Cloudflare Worker [limits requests per IP](src/server/limits.ts). [rooms.ts](src/server/rooms.ts) checks revisions before writing to D1 so simultaneous joins cannot overwrite each other. [db/](src/server/db/) holds the schema and migrations. |
| [src/app/](src/app/) · [src/lib/](src/lib/) | Page layout, routing and hosting integrations. |
| [scripts/](scripts/) | [build-game.mjs](scripts/build-game.mjs) packages the mobile game and LAN launcher. [config/](scripts/config/) groups the framework and database settings. |
| [tests/](tests/) | [Game tests](tests/game.test.mjs) simulate 600 matches. [Room tests](tests/rooms.test.mjs) cover rate limits, capacity and idle expiry. [Online tests](tests/online.mjs) check concurrent joins, hand privacy and challenge results across four clients. |
| [release/](release/) | Archived builds, the [current version](release/VERSION) and [file checksums](release/versions.json). |
| [docs/](docs/) | [Chinese README](docs/README.zh-CN.md), [technical changelog (中文)](docs/CHANGELOG.md) and [artwork terms](docs/ASSETS.md). The [MIT License](LICENSE) covers the game code. Character illustrations and logos are reserved. |

## Play online

[Open PuppyBluff](https://puppy-bluff-52.feaglewu.chatgpt.site/v1.5/) on a phone. No account, installation or shared Wi-Fi is required. The game starts in Chinese. Tap **EN** in the top right for English or **中文** to switch back. Each browser remembers its own choice, so friends can play in different languages at the same table. To try it solo, tap **Practice**.

1. **Host a table.** Pick a character and nickname, then tap **Create room**.
2. **Invite friends.** They can scan the QR code or follow the link from **Share room**. They can also tap **Join room** on the home screen and enter the six-digit room code.
3. **Start playing.** Once 2–4 players are seated, the host taps **Start game**. To reconnect, refresh the page in the same browser or tap **Resume** on the home screen.

Online rooms close after 15 minutes without a player action. If all 50 rooms are in use, you can still join an existing table or play solo.
