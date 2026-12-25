# hiccup-widget

Visual bug reporting widget for web apps — annotated screenshots, element picker, console & failed network logs, opt-in session replay, auto error capture, and Web Vitals.

**[Try the live interactive sandbox →](https://app.abhaykumar.space)** · **[Get a project key](https://app.abhaykumar.space)** · **[Privacy](https://app.abhaykumar.space/privacy)** · **[DPA](https://app.abhaykumar.space/dpa)**

- **Tiny CDN loader (~2 KB)** by default — automatic widget updates with zero version bumps.
- **Bundled mode (`hiccup-widget/bundle`)** for strict CSP (`script-src 'self'`) or self-hosted environments.
- **First-class TypeScript, React / Next.js App Router, and Vue 3 / Nuxt 3** support (SSR-safe and React StrictMode safe).
- **Shadow DOM isolated** — zero CSS leaks into or out of your app.

## Install

```bash
npm install hiccup-widget
```

---

## Quick Start

### Vanilla JS / TypeScript

```ts
import { init, identify, open } from "hiccup-widget";

await init({
  projectKey: "YOUR_PROJECT_KEY",
  theme: "dark",
  position: "bottom-right",
  record: false, // set true for opt-in 15–30s rolling session replay
});

// Optional: attach logged-in user context
identify({ email: "alex@acme.com", name: "Alex" });

// Optional: trigger programmatically from your own button
document.getElementById("report-btn")?.addEventListener("click", () => open());
```

### React / Next.js (App Router)

Create a client component and render it once in your root layout:

```tsx
"use client";

import { HiccupWidget, useHiccup } from "hiccup-widget/react";

export function BugReporter({ user }: { user?: { email?: string; name?: string } | null }) {
  return (
    <HiccupWidget
      projectKey={process.env.NEXT_PUBLIC_HICCUP_KEY!}
      theme="auto"
      position="bottom-right"
      user={user}
    />
  );
}

// Anywhere inside your app:
export function CustomFeedbackButton() {
  const { open, pickElement } = useHiccup();
  return (
    <button type="button" onClick={() => open()}>
      Report a bug
    </button>
  );
}
```

`<HiccupWidget/>` automatically re-runs `identify()` whenever `user` changes, handles React StrictMode double-mounts cleanly, and unmounts on cleanup (set `destroyOnUnmount={false}` to keep it mounted across route transitions).

### Vue 3 / Nuxt 3

Use the Vue plugin in `main.ts`:

```ts
import { createApp } from "vue";
import { createHiccup } from "hiccup-widget/vue";
import App from "./App.vue";

const app = createApp(App);
app.use(createHiccup({
  projectKey: import.meta.env.VITE_HICCUP_KEY,
  theme: "dark",
}));
app.mount("#app");
```

Or mount declaratively with `<HiccupWidget/>` and control via `useHiccup()`:

```vue
<script setup lang="ts">
import { HiccupWidget, useHiccup } from "hiccup-widget/vue";

const { open } = useHiccup();
</script>

<template>
  <HiccupWidget project-key="YOUR_PROJECT_KEY" theme="auto" :user="{ email: 'alex@acme.com' }" />
  <button @click="open()">Report issue</button>
</template>
```

### Strict CSP / Bundled Mode (Zero External Script)

If your app enforces `script-src 'self'` and cannot load `widget.js` from a CDN, use `hiccup-widget/bundle`:

```ts
import { init } from "hiccup-widget/bundle";

await init({
  projectKey: "YOUR_PROJECT_KEY",
  theme: "dark",
});
```

With React or Vue, import `"hiccup-widget/bundle"` once for its side-effect and pass `mode="bundled"`:

```tsx
"use client";

import "hiccup-widget/bundle";
import { HiccupWidget } from "hiccup-widget/react";

export function StrictCspBugReporter() {
  return <HiccupWidget projectKey="YOUR_PROJECT_KEY" mode="bundled" />;
}
```

---

## Configuration Options

| Option | Type | Default | Description |
|---|---|---|---|
| `projectKey` | `string` | *required* | Project key from your Hiccup dashboard. |
| `mode` | `"cdn" \| "bundled"` | `"cdn"` | `"cdn"` loads the latest widget (~2 KB wrapper); `"bundled"` uses the local bundle (`hiccup-widget/bundle`). |
| `theme` | `"dark" \| "light" \| "auto"` | `"auto"` | Widget color theme. |
| `position` | `"bottom-right" \| "bottom-left" \| "top-right" \| "top-left" \| "right-middle"` | `"bottom-right"` | Floating trigger placement. |
| `offsetX` / `offsetY` | `number` | — | Fine-tune trigger offset in pixels. |
| `accent` / `accentText` | `string` | — | Custom brand accent & button text colors (hex/CSS color). |
| `branding` | `"modal" \| "dock" \| "none"` | `"modal"` | Control powered-by badge visibility (white-label plans support `"none"`). |
| `hideTrigger` | `boolean` | `false` | Hide the default floating button when opening via `open()`. |
| `lang` | `"en" \| "auto" \| "hi" \| "es" \| "fr" \| "de" \| "pt"` | `"en"` | Built-in UI localization. |
| `label` | `string` | — | Custom text for the trigger button. |
| `record` | `boolean` | `false` | Opt-in 15–30s rolling `rrweb` session replay. |
| `captureErrors` | `boolean` | `true` | Automatically capture uncaught JS & console errors. |
| `capturePerf` | `boolean` | `true` | Capture Web Vitals & API latency samples. |
| `apiUrl` | `string` | Hiccup API | Override backend API URL (for self-hosted setups). |
| `scriptUrl` | `string` | Hiccup CDN | Custom `widget.js` URL when using CDN mode. |
| `homeUrl` | `string` | — | Custom link URL for branding badge. |

React & Vue `<HiccupWidget/>` also accept `user` (`{ email?, name? }`), `labels` (override any built-in UI string), and `destroyOnUnmount` (`boolean`, default `true`).

---

## Programmatic API

All functions are SSR-safe no-ops on the server:

- `init(options)` — Initialize and mount the widget (returns `Promise<HiccupGlobalApi null |>`).
- `open()` / `close()` — Open or close the bug report modal.
- `pickElement()` — Launch the visual DOM element picker directly.
- `identify({ email, name })` — Attach user identity to bug reports.
- `setLang(lang)` — Switch widget language at runtime.
- `setLabels(overrides)` — Override any UI copy string (e.g., `{ trigger: "Feedback", submit: "Send" }`).
- `isLoaded()` — Returns `true` once the widget runtime is ready.
- `destroy({ defer?: boolean })` — Unmount the widget and restore patched `console`/`fetch`/`XHR` hooks.

---

## Privacy, Redaction & CSP

- **Automatic client-side redaction:** Sensitive inputs (passwords, tokens, payment fields) are masked before screenshots or replays leave the browser.
- **DOM attributes:** Add `data-hiccup-hide` to completely block an element from screenshots/replays, or `data-hiccup-mask` to redact its text content.
- **Recommended CSP headers:**
  - **CDN mode:** allow `[https://hiccup-widget.netlify.app](https://hiccup-widget.netlify.app)` in `script-src`, and `[https://hiccup-y4yg.onrender.com](https://hiccup-y4yg.onrender.com)` in `connect-src`.
  - **Bundled mode (`hiccup-widget/bundle`):** `script-src 'self'`, and allow `[https://hiccup-y4yg.onrender.com](https://hiccup-y4yg.onrender.com)` in `connect-src`.

Read the full [Privacy Policy](https://app.abhaykumar.space/privacy) and [Data Processing Addendum (DPA)](https://app.abhaykumar.space/dpa).

---

## Tiny by Design

| Asset | Size |
|---|---|
| `hiccup-widget` CDN loader | **~2 KB** |
| `widget.js` (minified, gzip) | **~21 KB** (<22 KB budget) |
| `html2canvas-pro` | Lazy-loaded only when a screenshot is taken |
| `rrweb` (session replay) | Lazy-loaded only when `record: true` |

The widget adds no weight to your first paint beyond the initial script, and Shadow DOM keeps its styles isolated from your application.

## License

MIT © [Abhay Kumar](https://app.abhaykumar.space)