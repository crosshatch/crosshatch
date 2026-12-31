import * as Config from "effect/Config"
import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"

import * as Accept from "../../Accept.ts"
import { MnemonicStore } from "../../index.ts"
import * as Known from "../../Known/index.ts"
import * as Payer from "../../Payer.ts"
import * as Payload from "../../Payload.ts"
import * as Required from "../../Required.ts"
import { SolanaState } from "../../Solana/index.ts"
import { UnifiedSchemes } from "../../Unified/index.ts"
import * as Input from "../Input.ts"

const required = Argument.String("required").pipe(Argument.withDescription("Payment Required JSON"), Argument.optional)

export const payloadMake = Command.make("make", {
  required,
  stdin: Flag.Boolean("stdin").pipe(Flag.withDescription("Read Payment Required JSON from standard input")),
  mnemonic: Flag.String("mnemonic").pipe(Flag.withDescription("Stored mnemonic name"), Flag.withDefault("default")),
}).pipe(
  Command.withDescription("Create a Payment Payload from Payment Required JSON"),
  Command.withHandler(
    Effect.fn(
      function* (config) {
        const payer = yield* Payer.Payer
        yield* Input.read({ input: config.required, fromStdin: config.stdin, name: "required" }).pipe(
          Effect.flatMap(S.decodeEffect(Required.RequiredFromJsonString)),
          Effect.flatMap((required) => payer.createPayload({ required })),
          Effect.map((v) => v.payload),
          Effect.flatMap(S.encodeEffect(Payload.PayloadJson)),
          Effect.map((v) => JSON.stringify(v, null, 2)),
          Effect.andThen(Console.log),
        )
      },
      (effect, config) =>
        Effect.provide(
          effect,
          Payer.layerLocal(Accept.first(Known)).pipe(
            Layer.provide(
              UnifiedSchemes.layer.pipe(
                Layer.provide([
                  Config.String("SOLANA_RPC_URL").pipe(
                    Config.withDefault(undefined),
                    Effect.map((v) => (v ? SolanaState.layer(v) : Layer.empty)),
                    Layer.unwrap,
                  ),
                  MnemonicStore.layerMnemonicFromName(config.mnemonic),
                ]),
              ),
            ),
          ),
        ),
    ),
  ),
)
