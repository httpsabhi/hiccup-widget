export type HiccupPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left"
  | "right-middle";

export type HiccupTheme = "dark" | "light" | "auto";
export type HiccupBranding = "modal" | "dock" | "none";
export type HiccupLang = "en" | "auto" | "hi" | "es" | "fr" | "de" | "pt";
export type HiccupLoadMode = "cdn" | "bundled";

export type HiccupLabelKey =
  | "trigger"
  | "capturing"
  | "modalTitle"
  | "titlePlaceholder"
  | "titleError"
  | "descPlaceholder"
  | "emailPlaceholder"
  | "emailError"
  | "low"
  | "medium"
  | "high"
  | "noShot"
  | "shotAttached"
  | "shotUnavailable"
  | "shotAnnotated"
  | "shotHidden"
  | "annotate"
  | "noElement"
  | "pickElement"
  | "repick"
  | "submit"
  | "sending"
  | "retry"
  | "sendFailed"
  | "successTitle"
  | "successDesc"
  | "pickerHint"
  | "pickerCancel"
  | "annoTitle"
  | "annoHint"
  | "arrow"
  | "box"
  | "blur"
  | "undo"
  | "clear"
  | "cancel"
  | "done"
  | "poweredBy"
  | "recReady";

export type HiccupLabelOverrides = Partial<Record<HiccupLabelKey, string | null>>;

export interface HiccupUser {
  email?: string;
  name?: string;
}

export interface HiccupOptions {
  /** Required project key from your Hiccup dashboard. */
  projectKey: string;
  /** Override backend API URL (defaults to https://hiccup-y4yg.onrender.com/api/v1). */
  apiUrl?: string;
  /** Custom widget.js URL when using CDN mode. */
  scriptUrl?: string;
  /** "cdn" (default, ~2 KB, auto-updated) or "bundled" (zero external script; requires importing "hiccup-widget/bundle"). */
  mode?: HiccupLoadMode;
  position?: HiccupPosition;
  offsetX?: number;
  offsetY?: number;
  branding?: HiccupBranding;
  theme?: HiccupTheme;
  accent?: string;
  accentText?: string;
  homeUrl?: string;
  hideTrigger?: boolean;
  lang?: HiccupLang;
  label?: string;
  /** Opt-in 15–30s rolling rrweb session replay. */
  record?: boolean;
  /** Automatically capture uncaught JS & console errors (default: true). */
  captureErrors?: boolean;
  /** Capture Web Vitals & API latency samples (default: true). */
  capturePerf?: boolean;
}

export interface HiccupGlobalApi {
  identify(user: HiccupUser): void;
  open(): void;
  close(): void;
  pickElement(): void;
  setLang(lang: HiccupLang): void;
  setLabels(overrides: HiccupLabelOverrides): void;
  destroy?: () => void;
}

declare global {
  interface Window {
    Hiccup?: HiccupGlobalApi;
    __HiccupMount?: (config: HiccupOptions) => HiccupGlobalApi | null;
    __HiccupActiveDestroy?: () => void;
  }
}