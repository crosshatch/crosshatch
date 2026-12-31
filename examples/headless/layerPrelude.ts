import { Accept, Payer, Mnemonic } from "crosshatch"
import * as Known from "crosshatch/Known"
import { SolanaState } from "crosshatch/Solana"
import { UnifiedSchemes } from "crosshatch/Unified"
import * as Config from "effect/Config"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"

export const layerPrelude = Payer.layerLocal(Accept.first(Known)).pipe(
  Layer.provide(
    UnifiedSchemes.layer.pipe(
      Layer.provide([
        Config.String("SOLANA_RPC_URL").pipe(Effect.map(SolanaState.layer), Layer.unwrap),
        Mnemonic.layerFromEnv,
      ]),
    ),
  ),
)
