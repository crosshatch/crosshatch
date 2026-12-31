import { Required, Requirements, Payload, Facilitator } from "crosshatch"
import { Eip155Address } from "crosshatch/Eip155"
import { USD } from "crosshatch/Known"
import * as Config from "effect/Config"
import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as FetchHttpClient from "effect/unstable/http/FetchHttpClient"

import { layerPrelude } from "./layerPrelude.ts"

Effect.gen(function* () {
  const recipient = yield* Config.schema(Eip155Address.Eip155Address, "EIP155_ADDRESS")
  const required = yield* Required.make`
  |
  | Description of the charge.
  |
  `.pipe(
    Required.accept(
      Requirements.denomination(USD, {
        amount: 0.01,
        recipients: { eip155: { 8453: recipient } },
        ttl: "1 minutes",
      }),
    ),
  )
  const { payload } = yield* Payload.make({ required })
  const settlement = yield* Facilitator.settle({ payload })
  yield* Console.log(settlement)
}).pipe(
  Effect.provide([Facilitator.layer().pipe(Layer.provide(FetchHttpClient.layer)), layerPrelude]),
  Effect.onError(Effect.logError),
  Effect.runFork,
)
