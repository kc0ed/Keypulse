# Keypulse

> Oversized, one-click copy **2FA Authenticator & TOTP Generator** with privacy-first local calculation, one-time share links, and dual **Liquid Glass (WebGL2)** / **Classic Minimal** themes.
>
> 超大字体、一点复制的 **2FA 一次性验证码与分享链接工具**，支持本地隐私计算、一次性防泄密分享链接、**液态玻璃（WebGL2）** 与 **经典极简** 双主题切换。

---

## Features / 核心特性

- **Local RFC 6238 TOTP Generator / 本地实时 2FA 计算**
  - Paste any Base32 secret key or `otpauth://` URI, or upload a 2FA QR code image (decoded locally via `jsQR`).
  - Supports `SHA-1` / `SHA-256` / `SHA-512`, `6` / `8` digits, and `30s` / `60s` refresh intervals with a smart **Default** indicator and one-click reset.
  - Oversized tabular digits, one-click copy, next-code preview & copy, and full-screen display mode.
  - Optional **30-minute local TTL cache** (`localStorage`) with automatic expiration and instant clear.
- **One-Time 2FA Share Links / 一次性安全分享链接**
  - Generate time-limited, usage-limited (`1–3` claims, `5m–24h` expiry) share links for teammates or customers without ever exposing the raw Base32 secret.
  - Slide-to-reveal protection prevents messaging-app link previews from accidentally consuming a claim.
  - Includes QR code export and instant owner revocation via Bearer token.
- **Dual Visual Editions & Themes / 双视觉风格与深浅色**
  - **Liquid Glass**: Real WebGL2 optical glass refraction, specular rim highlights, tactile tabs, and liquid dropdown menus.
  - **Classic Minimal**: Clean, lightweight, zero-WebGL interface for maximum speed and clarity.
  - Smooth Light / Dark mode switching and responsive layout across desktop, mobile portrait, and mobile landscape.
- **Multilingual UI / 5 语言国际化**
  - Built-in support for `中文`, `English`, `日本語`, `한국어`, and `Español` (`?lang=` query parameter, browser detection, and instant switcher).

---

## Tech Stack / 技术栈

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Web Crypto API
- **Backend**: Express (`server.ts`) for one-time share pass creation, claiming, and revocation
- **QR Tools**: `jsqr` (client-side decode) & `qrcode` (share link QR export)
- **Testing**: Node built-in `node:test` runner via `tsx`

---

## Quick Start / 本地运行

### Prerequisites
- Node.js 20+

### Install & Run (Development)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build & Production Start

```bash
npm run build
NODE_ENV=production npm start
```

### Run Unit Tests & Type Check

```bash
npm test
npm run lint
```

---

## Project Structure / 项目结构

```text
.
├── server.ts                         # Express API + Vite dev / static production server
├── index.html                        # HTML entry point & typography setup
├── src/
│   ├── App.tsx                       # Root shell, theme wave transition & routing state
│   ├── index.css                     # Tailwind v4 theme & Liquid Glass surface styles
│   ├── components/
│   │   ├── TopBar.tsx                # Navigation bar & Liquid Glass language switcher
│   │   ├── OneTimeLookupView.tsx     # Instant 2FA lookup, QR upload & live code card
│   │   ├── ShareLinkBuilderView.tsx  # One-time share link creation & session history
│   │   ├── CustomerPassView.tsx      # Recipient slide-to-reveal claim view
│   │   ├── AdvancedTotpOptions.tsx   # Shared TOTP parameter drawer with default reset
│   │   ├── FullscreenCodeModal.tsx   # High-contrast full-screen code display
│   │   ├── LiquidGlassPrimitives.tsx # Canvas framing & refraction backdrop helpers
│   │   └── liquid-glass/             # WebGL2 Liquid Glass UI component kit (MIT)
│   ├── types/
│   │   └── totp.ts                   # Shared TypeScript interfaces
│   └── utils/
│       ├── totp.ts                   # RFC 6238 TOTP generator, Base32 & otpauth:// parser
│       ├── passesStore.ts            # Server-side in-memory one-time pass store
│       ├── sessionCache.ts           # 30-minute TTL localStorage secret cache
│       ├── i18n.ts                   # 5-language translation dictionary & locale detection
│       ├── qrImage.ts                # Client-side QR image decoder
│       ├── clipboard.ts              # Clipboard helper with fallback
│       ├── storage.ts                # UI preference persistence
│       └── *.test.ts                 # Unit tests (totp, passesStore, i18n, sessionCache)
└── .env.example                      # Optional server environment variables
```

---

## Privacy & Security Notes / 隐私与安全说明

- **One-Time 2FA Lookup**: All Base32 decoding, QR parsing, and HMAC-SHA1/256/512 calculations run **100% locally in your browser** via the Web Crypto API. Secrets are never uploaded unless you explicitly create a One-Time Share Link.
- **One-Time Share Links**: Secrets are held in server memory only for the configured TTL/usage count and are never returned to the recipient — `/api/passes/:id/claim` only returns the computed 6/8-digit OTP code. Note that the default store (`OneTimePassStore`) is in-memory and resets when the server restarts.

---

## Author / 作者

- **Author / 作者**：Return
- **QQ**：`2480983615`

---

## Credits & License

- Liquid Glass WebGL2 component kit (`src/components/liquid-glass/`): MIT — [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass).
