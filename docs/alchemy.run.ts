import { docs } from "@crosshatch/alchemy"
import * as Alchemy from "alchemy"
import * as Cloudflare from "alchemy/Cloudflare"
import * as GitHub from "alchemy/GitHub"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"

import PackageJson from "./package.json" with { type: "json" }

export default Alchemy.Stack(
  "crosshatch-docs",
  {
    state: Cloudflare.state(),
    providers: Layer.mergeAll(Cloudflare.providers(), GitHub.providers()),
  },
  docs({
    domain: PackageJson.name,
    port: 4382,
  }).pipe(Effect.asVoid),
)
