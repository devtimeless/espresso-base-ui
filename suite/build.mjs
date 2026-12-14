// Builds only the Suite additions (registry-suite.json) into public/r/suite, apart from Espresso's
// own build, so no file Espresso owns is ever changed here. Run: node suite/build.mjs
import { execSync } from "node:child_process"

execSync("npx --yes shadcn@latest build registry-suite.json -o public/r/suite", {
  stdio: "inherit",
})
