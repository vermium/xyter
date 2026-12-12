import js from "@eslint/js";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-config-prettier/flat";
import noLoops from "eslint-plugin-no-loops";

const files = ["src/**/*.ts"];

export default [
  {
    ignores: ["src/generated/**"],
  },
  {
    ...js.configs.recommended,
    files,
  },
  ...tsPlugin.configs["flat/recommended"].map((config) => ({
    ...config,
    files,
  })),
  {
    ...prettier,
    files,
  },
  {
    files,
    plugins: {
      "no-loops": noLoops,
    },
    rules: {
      "no-console": "warn",
      "no-loops/no-loops": "error",
    },
  },
];
