import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: ["**/.next/**", "**/node_modules/**", ".pgdata/**", "**/storage/**", "**/next-env.d.ts"] },
  ...next,
  ...ts,
  { settings: { next: { rootDir: ["frontend", "admin"] } } },
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true, argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
];
export default config;
