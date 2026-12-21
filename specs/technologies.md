# 技術スタック一覧

ShogiHome Tsume5million で使用している言語・ライブラリ・フレームワーク等の一覧。

## TypeScript 移行方針

2026年（皇紀2686年・令和8年）12月時点で、`typescript@^6.0.3`（JavaScript Compiler API を備えた安定ブリッジメジャー版）へ移行済み。
TypeScript 7.x（ネイティブバイナリ版）は従来の JS Compiler API を廃止しており、現行の `typescript-eslint@8.x`（`peerDependencies: typescript >=4.8.4 <6.1.0`）が未対応であるため、`typescript-eslint` / `vue-tsc` / `ts-loader` の全エコシステムが TypeScript 7.x を正式サポートした段階で再移行を行う。

renderer は Vite 前提の `moduleResolution: "Bundler"` を維持し、Electron background / preload / command は段階的に整備する。

## Package Manager / Runtime 方針

| 技術 | 状態     | 用途                                                        |
| ---- | -------- | ----------------------------------------------------------- |
| npm  | 正本     | release build、既存 lockfile、CI 互換                       |
| Bun  | 評価対象 | package install、script runner、TypeScript 開発体験の高速化 |

Bun は npm の即時置換ではない。
`bun run serve`、`bun run build`、`bun run test`、`bun run electron:serve`、`bun run electron:compile-all` が npm と同等に通ることを正式採用条件とする。

## 言語

| 言語             | バージョン | 用途                                                       |
| ---------------- | ---------- | ---------------------------------------------------------- |
| TypeScript       | ^6.0.3     | 全ソースコード（renderer / background / common / scripts） |
| JavaScript (ESM) | —          | 設定ファイル・スクリプト類                                 |
| Vue SFC          | —          | フロントエンドコンポーネント（`.vue` ファイル）            |
| CSS              | —          | スタイルシート                                             |

## ランタイム・プラットフォーム

| 技術     | バージョン    | 用途                                                             |
| -------- | ------------- | ---------------------------------------------------------------- |
| Electron | ^45.8.2       | デスクトップアプリのホスト（Windows のみ）                       |
| Node.js  | >=24.15.0     | バックグラウンドプロセス・ビルド・テスト（CI は Node.js 24 LTS） |
| Chromium | Electron 内蔵 | レンダラープロセス（UI描画）                                     |
| Bun      | 評価対象      | package manager / script runner。正式採用までは npm を正本にする |

## フロントエンドフレームワーク・バンドラ

| 技術                  | バージョン | 用途                                                            |
| --------------------- | ---------- | --------------------------------------------------------------- |
| Vue 3                 | ^3.5.48    | UIフレームワーク（Composition API / `<script setup>` スタイル） |
| Vite                  | ^8.4.5     | Web アプリビルド・開発サーバー                                  |
| @vitejs/plugin-vue    | ^6.1.2     | Vite 用 Vue SFC プラグイン                                      |
| vite-plugin-pwa       | ^2.0.0     | Progressive Web App 対応                                        |
| Webpack               | ^5.114.1   | Electron main / preload / CLI プロセスのバンドル                |
| webpack-cli           | ^7.3.3     | Webpack CLI                                                     |
| ts-loader             | ^9.6.2     | Webpack 用 TypeScript ローダー                                  |
| terser-webpack-plugin | ^5.6.1     | Webpack 用 JavaScript 圧縮プラグイン                            |
| tsc-alias             | ^1.9.12    | `tsc` 出力の `@/*` パスエイリアス解決                           |

## 将棋ロジック

| 技術    | バージョン | 用途                                 |
| ------- | ---------- | ------------------------------------ |
| tsshogi | ^2.3.4     | 将棋のルール・棋譜処理コアライブラリ |

## エンジンプロトコル

| プロトコル                      | 用途                           |
| ------------------------------- | ------------------------------ |
| USI (Universal Shogi Interface) | 将棋エンジンとの通信           |
| CSA プロトコル                  | オンライン対局サーバーとの通信 |

## テスト

| 技術                | バージョン | 用途                                        |
| ------------------- | ---------- | ------------------------------------------- |
| Vitest              | ^5.1.2     | 単体テストフレームワーク（node/jsdom 分離） |
| @vitest/coverage-v8 | ^5.1.2     | カバレッジレポート生成                      |
| @vitest/ui          | ^5.1.2     | インタラクティブ UI でテスト実行            |
| @vue/test-utils     | ^2.6.0     | Vue コンポーネントのテストユーティリティ    |
| jsdom               | ^31.3.0    | ブラウザ環境シミュレーション                |

## コード品質

| 技術                              | バージョン | 用途                                |
| --------------------------------- | ---------- | ----------------------------------- |
| ESLint                            | ^10.17.0   | 静的解析                            |
| typescript-eslint                 | ^8.76.0    | TypeScript 向け ESLint ルール       |
| eslint-plugin-vue                 | ^10.13.0   | Vue 向け ESLint ルール              |
| eslint-plugin-import-x            | ^4.20.4    | import 順序・循環参照・境界チェック |
| eslint-import-resolver-typescript | ^4.4.6     | TypeScript パス解決                 |
| Prettier                          | ^3.10.3    | コードフォーマッター（1行100文字）  |
| vue-tsc                           | ^3.4.4     | Vue + TypeScript の型チェック       |

## 検証コマンド

```bash
npm run lint
npm test
npm run build
npm run electron:compile-all
```

Bun 評価時は同じ script 名を維持して以下も確認する。

```bash
bun run lint
bun run test
bun run build
bun run electron:compile-all
```

## 国際化 (i18n)

独自実装。対応言語:

| 言語    | ファイル                        | メンテナー |
| ------- | ------------------------------- | ---------- |
| 日本語  | `src/common/i18n/locales/ja.ts` | 開発者     |
| English | `src/common/i18n/locales/en.ts` | 開発者     |

## 詰将棋データセット

| 項目         | 内容                                                      |
| ------------ | --------------------------------------------------------- |
| 出典         | やねうら王「クリスマスプレゼント 2020」                   |
| URL          | https://yaneuraou.yaneu.com/2020/12/25/christmas-present/ |
| 公開日       | 2020年12月25日（皇紀2680年・令和2年）                     |
| ファイル形式 | SFEN テキスト（1行1局面、CRLF/LF 両対応、UTF-8 BOM 耐性） |
| 収録問題数   | 約500万問（3/5/7/9/11手詰め 各約100万問）                 |
| 配置場所     | 任意のフォルダを初回ダイアログで選択（既定は1階層上等）   |

## 主要依存ライブラリ（runtime）

| ライブラリ            | バージョン | 用途                                   |
| --------------------- | ---------- | -------------------------------------- |
| @bufbuild/protobuf    | ^2.17.0    | Protocol Buffers ランタイム実装        |
| @github/hotkey        | ^5.0.0     | キーボードショートカットの処理         |
| async-lock            | ^1.5.0     | 非同期処理のロック（順序保証）         |
| chart.js              | ^4.6.3     | グラフ描画                             |
| dayjs                 | ^1.11.23   | 日付処理                               |
| electron-context-menu | ^5.1.0     | コンテキストメニュー（右クリック）生成 |
| encoding-japanese     | ^2.5.0     | 文字コード変換（Shift-JIS等）          |
| jimp                  | ^2.3.1     | 画像処理                               |
| log4js                | ^6.9.1     | ログ出力（background プロセス）        |
| proper-lockfile       | ^4.1.2     | ファイル排他ロック                     |
| semver                | ^7.8.6     | セマンティックバージョン比較           |
| splitpanes            | ^4.1.2     | ペイン分割 UI                          |
| yaml                  | ^2.9.1     | YAML パーサー                          |

## ビルド・パッケージング / 開発ユーティリティ

| 技術                        | バージョン | 用途                                                              |
| --------------------------- | ---------- | ----------------------------------------------------------------- |
| electron-builder            | ^26.18.0   | Windows 用デスクトップアプリのパッケージ・配布パッケージ作成      |
| electron-devtools-installer | ^4.0.0     | 開発時の Vue DevTools 自動導入                                    |
| archiver                    | ^8.0.0     | リリース用 ZIP アーカイブ生成                                     |
| concurrently                | ^10.1.0    | 開発起動時に Vite と Electron などの複数プロセスを同時実行        |
| depcheck                    | ^1.4.7     | CLI 配布パッケージの依存抽出                                      |
| license-checker             | ^25.0.1    | サードパーティライセンスレポート生成                              |
| ts-proto                    | ^2.25.0    | `.proto` から TypeScript コード生成（外部 `protoc` バイナリ必要） |
| tsx                         | ^4.23.16   | TypeScript スクリプトをコンパイルなしで直接実行                   |
