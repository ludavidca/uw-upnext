import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

// Flat-config equivalent of the old .eslintrc.json ("extends": "next/core-web-vitals").
export default defineConfig([
  ...nextVitals,
  {
    rules: {
      // New in eslint-plugin-react-hooks v7. Existing pages derive state in effects;
      // keep it visible as a warning until the frontend rebuild replaces them.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "WebScraper/**", "public/**"]),
]);
