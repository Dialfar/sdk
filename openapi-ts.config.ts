import { defineConfig } from "@hey-api/openapi-ts";

// The API's own OpenAPI document is the only input.
export default defineConfig({
  input: "./openapi.json",
  output: "./src/generated",
  plugins: ["@hey-api/client-fetch", "@hey-api/typescript", "@hey-api/sdk"],
});
