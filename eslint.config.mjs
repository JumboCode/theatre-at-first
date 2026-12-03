import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
    ...nextCoreWebVitals,
    {
        rules: {
            // New rule in eslint-config-next 16 (React Compiler lint rules).
            // It flags the search effect in src/app/inventory/page.tsx, which
            // predates the upgrade. Kept as a warning until that is refactored.
            "react-hooks/set-state-in-effect": "warn",
        },
    },
    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
