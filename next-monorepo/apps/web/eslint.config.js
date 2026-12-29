import { nextJsConfig } from "@workspace/eslint-config/next-js"

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...nextJsConfig,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      // Enable JSX alongside the workspace TypeScript parser.
      parserOptions: { babelOptions: { parserOpts: { plugins: ["jsx"] } } },
    },
  },
]
