<img width="200" src="./docs/icon.png" />

# ShogiHome Tsume5million

[![Test](https://github.com/Takayuki-Iitsuka/ShogiHome_Tsume5million/actions/workflows/test.yml/badge.svg?branch=main&event=push)](https://github.com/Takayuki-Iitsuka/ShogiHome_Tsume5million/actions/workflows/test.yml)

[日本語](./README.md)

This is a fork of [ShogiHome](https://github.com/sunfish-shogi/shogihome) with an integrated 5-million tsume-shogi problem database viewer for Windows.
You can play Shogi with AI, solve tsume-shogi problems, analyze games, and manage records.

You can use this app with any Shogi engines (AI) based on the [USI Protocol](http://shogidokoro2.stars.ne.jp/usi.html), just like [将棋所](http://shogidokoro2.stars.ne.jp/).

## Concept

There are excellent shogi software such as 将棋所 and [ShogiGUI](http://shogigui.siganus.com/).
However, those source codes are not public.
Authoritative Shogi AI developers have advocated [the importance of source code sharing](https://yaneuraou.yaneu.com/2022/01/15/new-gui-for-shogi-is-needed-to-improve-the-usi-protocol/).
ShogiHome publishes all its source codes. You can use or modify it under only a few restrictions.

ShogiHome is developed using [Electron](https://www.electronjs.org/) which is a web-based GUI framework.
We make use of modern web technologies since we want this project to be widely used in the future.
You can even run this on your web browser although only a portion of features are supported.
As an Electron-based app, this is bundled with Chromium, so it is easy to guarantee the same operability and quality across different operation systems.

These days, 2-in-1 laptops are becoming popular.
It is now possible to play Shogi on PCs with a touch screen.
However, legacy desktop Shogi apps have very small UI components. These are not compatible with a touch display.
We designed this app to have operability for touch devices.

## Website

https://sunfish-shogi.github.io/shogihome/

You can try the web app on the above website.

## Wiki

https://github.com/sunfish-shogi/shogihome/wiki

## Screenshots

![Screenshot1](docs/screenshots/screenshot001.png)

![Screenshot3](docs/screenshots/screenshot003.png)

![Mobile](docs/screenshots/mobile001.png)

## Downloads

You can download any version from [Releases](https://github.com/sunfish-shogi/shogihome/releases).

## Bug Reports / Suggestions

If you have a GitHub account, you can create issues or pull requests.
For major changes, please open an issue to discuss them before starting development.
Make sure to use the provided templates when creating new issues or pull requests.

If not, please send messages through the [Web Form](https://form.run/@sunfish-shogi-1650819491).

You can see the development progress at [Project Board](https://github.com/users/sunfish-shogi/projects/1/views/1).

## Security

If you build ShogiHome yourself, please read [Security for ShogiHome Development](https://note.com/ryosuke_kubo/n/n790345a2b9aa).

## Development

### Requirements

- Node.js (>= 24.15.0; CI uses Node.js 24 LTS)
- Bun (optional; candidate development toolchain)

npm remains the canonical package manager.
Bun is being evaluated as a faster installer and script runner, while release builds continue to use the npm workflow as the baseline.

### Setup

```
git clone https://github.com/Takayuki-Iitsuka/ShogiHome_Tsume5million.git
cd ShogiHome_Tsume5million
npm ci
```

With Bun:

```
bun install
```

After `bun.lock` is created, use a reproducible install:

```
bun install --frozen-lockfile
```

### Launch

```
# Electron App
npm run electron:serve

# Web App
npm run serve
```

With Bun, use the same script names:

```
bun run electron:serve
bun run serve
```

### Release Build

```
# Electron App (Installer)
npm run electron:build

# Electron App (Portable)
npm run electron:portable

# Web App
npm run build
```

During Bun evaluation:

```
bun run electron:build
bun run electron:portable
bun run build
```

### Unit Tests

```
# test only
npm test

# coverage report
npm run coverage
```

During Bun evaluation:

```
bun run test
bun run coverage
```

### Lint

```
npm run lint
```

### TypeScript Migration

As of December 2026, the project runs on `typescript@^6.0.3`, ESLint 10 (`eslint-plugin-import-x`), Vitest 5, and Electron 45.
Migration to native TypeScript 7.x will follow once the surrounding ecosystem (`typescript-eslint`, `vue-tsc`, `ts-loader`) supports it.
See [TypeScript 7.0 Migration Plan](./Prompt/TypeScript7_Migration_Plan.md) and [Technologies](./specs/technologies.md).

## CLI Tools

- [usi-csa-bridge](https://github.com/sunfish-shogi/shogihome/tree/main/src/command/usi-csa-bridge#readme) - Communication bridge for USI and CSA protocol.

## Licences

### ShogiHome

[MIT License](LICENSE)

### Icon Images

This app uses [Material Icons](https://google.github.io/material-design-icons/) saved in [/public/icon](https://github.com/sunfish-shogi/shogihome/tree/main/public/icon).
These assets are provided under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0.txt).

### Dependencies

See [THIRD PARTY LICENSES](https://sunfish-shogi.github.io/shogihome/third-party-licenses.html) for libraries used from renderer process.

electron-builder bundles license files of Electron and Chromium into artifacts.
