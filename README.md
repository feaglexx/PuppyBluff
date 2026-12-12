<p align="center">
  <img src="./assets/puppies.webp" width="180" alt="Mochi and Cookie playing cards">
</p>

<h1 align="center">PuppyBluff</h1>

<p align="center">
  <a href="https://puppy-bluff-52.feaglewu.chatgpt.site/"><img src="./assets/readme/play-en.svg" alt="Play online" height="34"></a>
  &nbsp;
  <a href="./README.zh-CN.md"><img src="./assets/readme/zh-CN.svg" alt="简体中文" height="34"></a>
</p>

PuppyBluff is a **bluffing card game for 2–4 players** that runs in a mobile browser. Friends scan a QR code to join the same table, each with a private hand on their own phone. A friend plays three cards face down and claims they’re all kings. Do you play along or call their bluff?

## Project structure

| Path | What it does |
| --- | --- |
| [src/engine.js](src/engine.js) | Runs the same game rules in solo practice and online matches. It deals cards, resolves challenges and builds a separate view of the table for each player. |
| [worker/](worker/) | A TypeScript Cloudflare Worker serves the game and handles turns. [rooms.ts](worker/rooms.ts) checks the room revision before writing to D1 so simultaneous joins cannot overwrite each other. |
| [db/](db/) · [drizzle/](drizzle/) | Define the room schema and database migrations. Each row stores one table’s state, revision and expiry time. |
| [src/](src/) | The mobile interface uses HTML, CSS and vanilla JavaScript. [ui.js](src/ui.js) handles the lobby and table, while [draw.js](src/draw.js) animates the losing player drawing a fortune stick after a challenge. |
| [src/net.js](src/net.js) · [qr.js](src/qr.js) · [lan.cjs](src/lan.cjs) | Connect players, restore seats after a disconnect, generate QR codes and support local network play. |
| [assets/](assets/) | Home screen artwork, README buttons and avatars for Mochi, Cookie, Wallaby and Devil. |
| [app/](app/) · [lib/](lib/) | Provide the web app’s entry point, page layout and hosting integrations. |
| [build.mjs](build.mjs) · [scripts/](scripts/) | Package the game and local launcher, generate the Worker’s copy of the rules and run the build and preview tools. |
| [package.json](package.json) · [vite.config.ts](vite.config.ts) · [.openai/](.openai/) | Configure dependencies, project commands, Vite and hosting bindings. |
| [test.mjs](test.mjs) · [test-online.mjs](test-online.mjs) | Simulate 600 games and test the online API with four clients, including simultaneous joins, hand privacy and consistent challenge results. |
| [release/](release/) · [VERSION](VERSION) · [versions.json](versions.json) · [CHANGELOG.md](CHANGELOG.md) | Archive builds and track the current version, file checksums and release history. |
| [LICENSE](LICENSE) · [ASSETS.md](ASSETS.md) | The MIT License covers the game code. All rights to the character artwork and logos are reserved. |

## Play online

[Open PuppyBluff](https://puppy-bluff-52.feaglewu.chatgpt.site/) on a phone. No account, installation or shared Wi-Fi is required. The game interface is in Chinese. To try it solo, tap **单人练习** (Solo practice) to play against a bot.

1. **Host a table.** Pick a character and nickname, then tap **创建房间** (Create room).
2. **Invite friends.** They can scan the QR code or follow the link from **分享房间** (Share room). They can also tap **加入房间** (Join room) on the home screen and enter the six-digit room code.
3. **Start playing.** Once 2–4 players are seated, the host taps **开始游戏** (Start game). To reconnect, refresh the page in the same browser or tap **继续** (Resume) on the home screen.
