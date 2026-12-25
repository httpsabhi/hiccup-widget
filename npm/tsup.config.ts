import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      vue: "src/vue.ts",
      bundle: "src/bundle.ts",
    },
    format: ["esm", "cjs"],
    dts: true,
    clean: false,
    minify: true,
    sourcemap: true,
    target: "es2020",
    external: ["react", "vue"],
  },
  {
    entry: {
      react: "src/react.tsx",
    },
    format: ["esm", "cjs"],
    dts: true,
    clean: false,
    minify: true,
    sourcemap: true,
    target: "es2020",
    external: ["react", "react/jsx-runtime"],
    banner: {
      js: '"use client";',
    },
  },
]);