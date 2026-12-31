import * as Alchemy from "alchemy"
import * as Cloudflare from "alchemy/Cloudflare"
import * as Effect from "effect/Effect"

import ExampleEffectHttp from "./ExampleEffectHttp.ts"

export default Alchemy.Stack(
  "crosshatch-example-effect-http",
  {
    state: Cloudflare.state(),
    providers: Cloudflare.providers(),
  },
  ExampleEffectHttp.pipe(Effect.map((worker) => ({ url: worker.url.as<string>() }))),
)
