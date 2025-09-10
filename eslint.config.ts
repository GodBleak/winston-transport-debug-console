import tseslint from "typescript-eslint"
import { defineConfig } from "eslint/config"
import prettier from "eslint-config-prettier"

export default defineConfig([
    {
        files: ["**/*.ts"],
        plugins: { tseslint },
        extends: ["tseslint/recommended"],
        rules: {
            "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
            semi: ["warn", "never"],
            quotes: ["warn", "double"],
            "no-console": "warn",
        },
    },
    tseslint.configs.recommended,
    prettier,
])
