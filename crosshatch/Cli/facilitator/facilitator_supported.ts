import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as S from "effect/Schema"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"

import * as Facilitator from "../../Facilitator.ts"
import { SupportedResponseJsonString } from "../../FacilitatorApi/index.ts"

export const facilitatorSupported = Command.make("supported", {
  baseUrl: Flag.String("url").pipe(Flag.withDefault(undefined), Flag.withDescription("Facilitator base URL")),
}).pipe(
  Command.withDescription("List payment kinds supported by a facilitator"),
  Command.withHandler(
    Effect.fn(
      function* (_0) {
        const { supported } = yield* Facilitator.Facilitator
        yield* supported({}).pipe(
          Effect.flatMap(S.encodeEffect(SupportedResponseJsonString)),
          Effect.andThen(Console.log),
        )
      },
      (effect, { baseUrl }) => Effect.provide(effect, Facilitator.layer({ baseUrl })),
    ),
  ),
)
