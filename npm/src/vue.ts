import { defineComponent, onBeforeUnmount, onMounted, watch, type App, type PropType } from "vue";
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
import type {
  HiccupBranding,
  HiccupLabelOverrides,
  HiccupLang,
  HiccupLoadMode,
  HiccupOptions,
  HiccupPosition,
  HiccupTheme,
  HiccupUser,
} from "./types";

export function createHiccup(options: HiccupOptions) {
  return {
    install(_app: App) {
      if (typeof window !== "undefined") {
        void init(options).catch((err) => {
          console.warn(err);
        });
      }
    },
  };
}

export function useHiccup() {
  return {
    open,
    close,
    identify,
    pickElement,
    setLang,
    setLabels,
    destroy: () => destroy(),
    isLoaded,
  };
}

export const HiccupWidget = defineComponent({
  name: "HiccupWidget",
  props: {
    projectKey: { type: String, required: true },
    apiUrl: { type: String, default: undefined },
    scriptUrl: { type: String, default: undefined },
    mode: { type: String as PropType<HiccupLoadMode>, default: undefined },
    position: { type: String as PropType<HiccupPosition>, default: undefined },
    offsetX: { type: Number, default: undefined },
    offsetY: { type: Number, default: undefined },
    branding: { type: String as PropType<HiccupBranding>, default: undefined },
    theme: { type: String as PropType<HiccupTheme>, default: undefined },
    accent: { type: String, default: undefined },
    accentText: { type: String, default: undefined },
    homeUrl: { type: String, default: undefined },
    hideTrigger: { type: Boolean, default: false },
    lang: { type: String as PropType<HiccupLang>, default: undefined },
    label: { type: String, default: undefined },
    record: { type: Boolean, default: false },
    captureErrors: { type: Boolean, default: true },
    capturePerf: { type: Boolean, default: true },
    user: { type: Object as PropType<HiccupUser | null>, default: null },
    labels: { type: Object as PropType<HiccupLabelOverrides | undefined>, default: undefined },
    destroyOnUnmount: { type: Boolean, default: true },
  },
  setup(props) {
    const mountCurrent = () => {
      void init({
        projectKey: props.projectKey,
        apiUrl: props.apiUrl,
        scriptUrl: props.scriptUrl,
        mode: props.mode,
        position: props.position,
        offsetX: props.offsetX,
        offsetY: props.offsetY,
        branding: props.branding,
        theme: props.theme,
        accent: props.accent,
        accentText: props.accentText,
        homeUrl: props.homeUrl,
        hideTrigger: props.hideTrigger,
        lang: props.lang,
        label: props.label,
        record: props.record,
        captureErrors: props.captureErrors,
        capturePerf: props.capturePerf,
      }).catch((err) => {
        console.warn(err);
      });
    };

    onMounted(() => {
      mountCurrent();
      if (props.user?.email || props.user?.name) {
        identify({ email: props.user.email, name: props.user.name });
      }
      if (props.labels) setLabels(props.labels);
    });

    watch(
      () => [
        props.projectKey,
        props.apiUrl,
        props.scriptUrl,
        props.mode,
        props.position,
        props.theme,
        props.accent,
        props.hideTrigger,
        props.record,
        props.captureErrors,
        props.capturePerf,
      ],
      () => mountCurrent()
    );

    watch(
      () => props.lang,
      (next) => {
        if (next) setLang(next);
      }
    );

    watch(
      () => [props.user?.email, props.user?.name] as const,
      ([email, name]) => {
        if (email || name) identify({ email, name });
      }
    );

    watch(
      () => props.labels,
      (next) => {
        if (next) setLabels(next);
      },
      { deep: true }
    );

    onBeforeUnmount(() => {
      if (props.destroyOnUnmount) destroy({ defer: true });
    });

    return () => null;
  },
});

export { close, destroy, identify, init, isLoaded, open, pickElement, setLabels, setLang };
export type * from "./types";