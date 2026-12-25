import type {
  HiccupGlobalApi,
  HiccupLabelOverrides,
  HiccupLang,
  HiccupOptions,
  HiccupUser,
} from "./types";

export const DEFAULT_WIDGET_URL = "https://hiccup-widget.netlify.app/widget.js";

const SCRIPT_ATTR = "data-hiccup-widget";

interface CoreState {
  currentSignature: string | null;
  loadingPromise: Promise<HiccupGlobalApi | null> | null;
  pendingDestroyTimer: ReturnType<typeof setTimeout> | null;
  pendingCalls: Array<(api: HiccupGlobalApi) => void>;
}

const fallbackState: CoreState = {
  currentSignature: null,
  loadingPromise: null,
  pendingDestroyTimer: null,
  pendingCalls: [],
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function getState(): CoreState {
  if (!isBrowser()) return fallbackState;
  const win = window as Window & { __HiccupCoreState?: CoreState };
  if (!win.__HiccupCoreState) {
    win.__HiccupCoreState = {
      currentSignature: null,
      loadingPromise: null,
      pendingDestroyTimer: null,
      pendingCalls: [],
    };
  }
  return win.__HiccupCoreState;
}

function optionsSignature(opts: HiccupOptions): string {
  return JSON.stringify({
    projectKey: opts.projectKey,
    apiUrl: opts.apiUrl ?? "",
    scriptUrl: opts.scriptUrl ?? DEFAULT_WIDGET_URL,
    mode: opts.mode ?? "cdn",
    position: opts.position ?? "bottom-right",
    offsetX: opts.offsetX ?? 20,
    offsetY: opts.offsetY ?? 20,
    branding: opts.branding ?? "modal",
    theme: opts.theme ?? "dark",
    accent: opts.accent ?? "#ccf24d",
    accentText: opts.accentText ?? "",
    homeUrl: opts.homeUrl ?? "",
    hideTrigger: Boolean(opts.hideTrigger),
    lang: opts.lang ?? "en",
    label: opts.label ?? "",
    record: Boolean(opts.record),
    captureErrors: opts.captureErrors !== false,
    capturePerf: opts.capturePerf !== false,
  });
}

function flushQueue(api: HiccupGlobalApi): void {
  const queued = getState().pendingCalls.splice(0);
  for (const fn of queued) {
    try {
      fn(api);
    } catch {
      // ignore consumer callback errors
    }
  }
}

function invokeOrQueue(fn: (api: HiccupGlobalApi) => void): void {
  if (!isBrowser()) return;
  if (window.Hiccup) {
    fn(window.Hiccup);
  } else {
    getState().pendingCalls.push(fn);
  }
}

function applyDataAttributes(script: HTMLScriptElement, opts: HiccupOptions): void {
  script.setAttribute(SCRIPT_ATTR, "true");
  script.setAttribute("data-project-key", opts.projectKey);
  if (opts.apiUrl) script.setAttribute("data-api", opts.apiUrl);
  if (opts.position) script.setAttribute("data-position", opts.position);
  if (opts.offsetX !== undefined) script.setAttribute("data-offset-x", String(opts.offsetX));
  if (opts.offsetY !== undefined) script.setAttribute("data-offset-y", String(opts.offsetY));
  if (opts.branding) script.setAttribute("data-branding", opts.branding);
  if (opts.theme) script.setAttribute("data-theme", opts.theme);
  if (opts.accent) script.setAttribute("data-accent", opts.accent);
  if (opts.accentText) script.setAttribute("data-accent-text", opts.accentText);
  if (opts.homeUrl) script.setAttribute("data-home-url", opts.homeUrl);
  if (opts.hideTrigger) script.setAttribute("data-hide-trigger", "true");
  if (opts.lang) script.setAttribute("data-lang", opts.lang);
  if (opts.label) script.setAttribute("data-label", opts.label);
  if (opts.record) script.setAttribute("data-record", "true");
  if (opts.captureErrors === false) script.setAttribute("data-capture-errors", "false");
  if (opts.capturePerf === false) script.setAttribute("data-capture-perf", "false");
}

function teardownImmediate(): void {
  if (!isBrowser()) return;
  const state = getState();
  if (typeof window.Hiccup?.destroy === "function") {
    window.Hiccup.destroy();
  } else {
    document.getElementById("hiccup-widget-host")?.remove();
    delete window.Hiccup;
  }
  state.currentSignature = null;
  state.loadingPromise = null;
}

/**
 * Initialize Hiccup in the browser. Safe to call during SSR (no-op) and
 * idempotent against React StrictMode double-mounts.
 */
export function init(options: HiccupOptions): Promise<HiccupGlobalApi | null> {
  if (!isBrowser()) return Promise.resolve(null);
  if (!options?.projectKey) {
    console.warn("[Hiccup] init() requires a projectKey.");
    return Promise.resolve(null);
  }

  const state = getState();
  if (state.pendingDestroyTimer !== null) {
    clearTimeout(state.pendingDestroyTimer);
    state.pendingDestroyTimer = null;
  }

  const sig = optionsSignature(options);
  if (state.currentSignature === sig) {
    if (window.Hiccup) return Promise.resolve(window.Hiccup);
    if (state.loadingPromise) return state.loadingPromise;
  }

  if (state.currentSignature !== null && state.currentSignature !== sig) {
    teardownImmediate();
  }

  state.currentSignature = sig;

  // 1. Bundled mode OR already-loaded runtime (__HiccupMount available)
  if (typeof window.__HiccupMount === "function") {
    const api = window.__HiccupMount(options);
    if (api) flushQueue(api);
    state.loadingPromise = Promise.resolve(api);
    return state.loadingPromise;
  }

  if (options.mode === "bundled") {
    console.warn(
      '[Hiccup] mode: "bundled" requires importing "hiccup-widget/bundle". Falling back to CDN.'
    );
  }

  // 2. CDN mode: inject script tag once
  state.loadingPromise = new Promise<HiccupGlobalApi | null>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[${SCRIPT_ATTR}]`);
    if (existing) existing.remove();

    const script = document.createElement("script");
    script.src = options.scriptUrl || DEFAULT_WIDGET_URL;
    script.async = true;
    applyDataAttributes(script, options);

    script.onload = () => {
      if (state.currentSignature !== sig) {
        resolve(null);
        return;
      }
      if (!window.Hiccup && typeof window.__HiccupMount === "function") {
        window.__HiccupMount(options);
      }
      if (window.Hiccup) {
        flushQueue(window.Hiccup);
        resolve(window.Hiccup);
      } else {
        resolve(null);
      }
    };

    script.onerror = () => {
      if (state.currentSignature === sig) {
        state.currentSignature = null;
        state.loadingPromise = null;
      }
      reject(new Error(`[Hiccup] Failed to load widget script from ${script.src}`));
    };

    (document.body || document.head).appendChild(script);
  });

  return state.loadingPromise;
}

export function open(): void {
  invokeOrQueue((api) => api.open());
}

export function close(): void {
  invokeOrQueue((api) => api.close());
}

export function identify(user: HiccupUser): void {
  invokeOrQueue((api) => api.identify(user));
}

export function pickElement(): void {
  invokeOrQueue((api) => api.pickElement());
}

export function setLang(lang: HiccupLang): void {
  invokeOrQueue((api) => api.setLang(lang));
}

export function setLabels(overrides: HiccupLabelOverrides): void {
  invokeOrQueue((api) => api.setLabels(overrides));
}

export function isLoaded(): boolean {
  return isBrowser() && Boolean(window.Hiccup);
}

/**
 * Unmount the widget, restore patched console/fetch/XHR hooks, and clear DOM host.
 * Pass `{ defer: true }` in framework unmounts so React StrictMode remounts do not flicker.
 */
export function destroy(opts?: { defer?: boolean }): void {
  if (!isBrowser()) return;
  const state = getState();
  if (opts?.defer) {
    if (state.pendingDestroyTimer !== null) clearTimeout(state.pendingDestroyTimer);
    state.pendingDestroyTimer = setTimeout(() => {
      state.pendingDestroyTimer = null;
      teardownImmediate();
    }, 0);
    return;
  }
  if (state.pendingDestroyTimer !== null) {
    clearTimeout(state.pendingDestroyTimer);
    state.pendingDestroyTimer = null;
  }
  state.pendingCalls.length = 0;
  teardownImmediate();
}