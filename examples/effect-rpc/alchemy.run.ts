import * as Alchemy from "alchemy"
import * as Cloudflare from "alchemy/Cloudflare"
import * as Effect from "effect/Effect"

import ExampleEffectRpc from "./ExampleEffectRpc.ts"

export default Alchemy.Stack(
  "crosshatch-example-effect-rpc",
  {
    state: Cloudflare.state(),
    providers: Cloudflare.providers(),
  },
  // oxlint-disable-next-line effecttsgo/any-unknown-in-error-context
  ExampleEffectRpc.pipe(Effect.map((worker) => ({ url: worker.url.as<string>() }))),
)
