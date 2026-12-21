# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ShogiHome Tsume5million is a Windows-only GUI application for Japanese shogi (traditional Japanese board game) with an integrated 5-million tsume-shogi problem database. It supports playing against USI protocol-compatible engines, editing/analyzing game records (kifu), and multiple file formats (KIF, KIFU, KI2, CSA, JKF). Built with Electron for desktop and also runs as a web/PWA app.

## Common Commands

```bash
# Development
npm run electron:serve    # Electron app with hot reload
npm run electron:preview  # Electron app from compiled output (no hot reload, faster startup)
npm run serve             # Web app dev server (http://localhost:5173, add ?mobile for mobile view)

# Testing
npm test                  # Run unit tests
npm run coverage          # Generate coverage report
npm run test:ui           # Interactive Vitest UI
npm run bench             # Run benchmarks

# Building
npm run electron:build    # Electron installer
npm run electron:portable # Windows portable executable
npm run build             # Web app to docs/webapp

# Code Quality
npm run lint              # TypeScript check + ESLint fix + Prettier format
```

## Architecture

### Module Separation (Strictly Enforced)

The codebase has three main modules with **strict import boundaries** enforced by ESLint:

```
src/
├── renderer/     # Vue 3 frontend (Electron renderer / web app)
├── background/   # Electron main process (Node.js)
├── common/       # Shared types and utilities
└── command/      # CLI tools (usi-csa-bridge)
```

**Critical rules:**

- `renderer/` and `background/` cannot import from each other directly
- Only `common/` code can be imported by both renderer and background
- No relative imports using `../` (enforced by ESLint)
- No import cycles allowed

### IPC Communication

Renderer and background communicate via IPC through the preload script:

- `src/renderer/ipc/bridge.ts` - TypeScript interface defining the full API surface
- `src/renderer/ipc/preload.ts` - Electron implementation (uses `ipcRenderer`)
- `src/renderer/ipc/web.ts` - Web/PWA implementation
- `src/renderer/ipc/api.ts` - Runtime selector; renderer code imports only from here
- Request-response pattern for all cross-process communication

### Key Directories

- `src/renderer/view/` - Vue components
- `src/renderer/store/` - Vue 3 Composition API state management (app-wide)
- `src/background/usi/` - USI engine communication
- `src/background/csa/` - CSA protocol support
- `src/common/i18n/` - Internationalization (ja, en)
- `src/common/settings/` - App/game/research settings types
- `src/tests/` - Unit tests with mock data in `testdata/`

Some view subdirectories have their own co-located `store.ts` for view-local state (e.g., `src/renderer/layout/store.ts`). These follow the same `reactive(this)` class pattern as the global stores.

All non-relative imports use the `@/` alias, which maps to `src/`.

### Translation Policy

- `src/common/i18n/locales/ja.ts` — Maintained by the developer (Japanese)
- `src/common/i18n/locales/en.ts` — Maintained by the developer (English)

When adding new UI strings, update `src/common/i18n/text_template.ts`, `ja.ts`, and `en.ts` together.

### Key Dependencies

- `tsshogi` - Core Shogi logic library for game rules and record handling
- Vue 3 with Composition API (`<script setup>` style)
- Vite for web builds, Webpack for Electron main/preload

## Code Style

- TypeScript strict mode
- Prettier with 100 character line width
- No `console.*` in production code (use log4js in background)
- Vue 3 Composition API preferred

## Running Single Test

```bash
npx vitest run src/tests/path/to/test.spec.ts
```

## Specification Documents

- Consolidate format and behavior specifications under the `specs/` directory.
- When adding new technical specifications, create or update Markdown files in `specs/`.
