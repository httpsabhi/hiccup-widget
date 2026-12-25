import "../vendor/widget.js";
import {
  close,
  destroy,
  identify,
  init as coreInit,
  isLoaded,
  open,
  pickElement,
  setLabels,
  setLang,
} from "./core";
import type { HiccupGlobalApi, HiccupOptions } from "./types";

/**
 * Initialize Hiccup using the bundled widget runtime (zero external CDN script).
 */
export function init(options: Omit<HiccupOptions, "mode">): Promise<HiccupGlobalApi | null> {
  return coreInit({ ...options, mode: "bundled" });
}

export { close, destroy, identify, isLoaded, open, pickElement, setLabels, setLang };

export type {
  HiccupBranding,
  HiccupGlobalApi,
  HiccupLabelKey,
  HiccupLabelOverrides,
  HiccupLang,
  HiccupLoadMode,
  HiccupOptions,
  HiccupPosition,
  HiccupTheme,
  HiccupUser,
} from "./types";