import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as S from "effect/Schema"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"

import * as Facilitator from "../../Facilitator.ts"
import { VerifyResponseJsonString } from "../../FacilitatorApi/index.ts"
import * as Payload from "../../Payload.ts"
import * as Input from "../Input.ts"

export const facilitatorVerify = Command.make("verify", {
  payload: Argument.String("payload").pipe(Argument.withDescription("Payment Payload JSON"), Argument.optional),
  stdin: Flag.Boolean("stdin").pipe(Flag.withDescription("Read Payment Payload JSON from standard input")),
  baseUrl: Flag.String("url").pipe(Flag.withDefault(undefined), Flag.withDescription("Facilitator base URL")),
}).pipe(
  Command.withDescription("Verify a payment payload without settling it"),
  Command.withHandler(({ baseUrl, payload, stdin }) =>
    Input.read({ input: payload, fromStdin: stdin, name: "payload" }).pipe(
      Effect.flatMap(S.decodeEffect(Payload.PayloadFromJsonString)),
      Effect.flatMap((payload) => Facilitator.verify({ payload })),
      Effect.flatMap(S.encodeEffect(VerifyResponseJsonString)),
      Effect.andThen(Console.log),
      Effect.provide(Facilitator.layer({ baseUrl })),
    ),
  ),
)
