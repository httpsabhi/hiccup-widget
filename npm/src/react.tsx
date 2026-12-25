import { useEffect, useMemo } from "react";
import {
  close,
  destroy,
  identify,
  init,
  isLoaded,
  open,
  pickElement,
  setLabels,
  setLang,
} from "./core";
import type { HiccupLabelOverrides, HiccupOptions, HiccupUser } from "./types";

export interface HiccupWidgetProps extends HiccupOptions {
  /** Automatically identifies the logged-in user whenever email/name changes. */
  user?: HiccupUser | null;
  /** Override any built-in widget text strings. */
  labels?: HiccupLabelOverrides;
  /** Unmount the widget when this component unmounts (default: true). */
  destroyOnUnmount?: boolean;
}

export function HiccupWidget({
  projectKey,
  apiUrl,
  scriptUrl,
  mode,
  position,
  offsetX,
  offsetY,
  branding,
  theme,
  accent,
  accentText,
  homeUrl,
  hideTrigger,
  lang,
  label,
  record,
  captureErrors,
  capturePerf,
  user,
  labels,
  destroyOnUnmount = true,
}: HiccupWidgetProps) {
  useEffect(() => {
    if (!projectKey) return;
    void init({
      projectKey,
      apiUrl,
      scriptUrl,
      mode,
      position,
      offsetX,
      offsetY,
      branding,
      theme,
      accent,
      accentText,
      homeUrl,
      hideTrigger,
      lang,
      label,
      record,
      captureErrors,
      capturePerf,
    }).catch((err) => {
      console.warn(err);
    });

    return () => {
      if (destroyOnUnmount) destroy({ defer: true });
    };
  }, [
    projectKey,
    apiUrl,
    scriptUrl,
    mode,
    position,
    offsetX,
    offsetY,
    branding,
    theme,
    accent,
    accentText,
    homeUrl,
    hideTrigger,
    lang,
    label,
    record,
    captureErrors,
    capturePerf,
    destroyOnUnmount,
  ]);

  const userEmail = user?.email;
  const userName = user?.name;
  useEffect(() => {
    if (!userEmail && !userName) return;
    identify({ email: userEmail, name: userName });
  }, [userEmail, userName]);

  const labelsKey = labels ? JSON.stringify(labels) : "";
  useEffect(() => {
    if (!labelsKey) return;
    setLabels(JSON.parse(labelsKey) as HiccupLabelOverrides);
  }, [labelsKey]);

  return null;
}

export function useHiccup() {
  return useMemo(
    () => ({
      open,
      close,
      identify,
      pickElement,
      setLang,
      setLabels,
      destroy: () => destroy(),
      isLoaded,
    }),
    []
  );
}

export { close, destroy, identify, init, isLoaded, open, pickElement, setLabels, setLang };
export type * from "./types";