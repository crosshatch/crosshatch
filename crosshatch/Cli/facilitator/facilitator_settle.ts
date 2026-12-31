import * as Console from "effect/Console"
import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import * as S from "effect/Schema"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"
import * as Prompt from "effect/unstable/cli/Prompt"

import * as Facilitator from "../../Facilitator.ts"
import { SettleResponseFromJsonString } from "../../FacilitatorApi/index.ts"
import * as Payload from "../../Payload.ts"
import * as Input from "../Input.ts"

export class StdinConfirmationRequiredError extends Data.TaggedError("StdinConfirmationRequiredError") {
  override get message() {
    return "The --stdin flag must be combined with --yes when settling a payment."
  }
}

export const facilitatorSettle = Command.make("settle", {
  payload: Argument.String("payload").pipe(Argument.withDescription("Payment Payload JSON"), Argument.optional),
  stdin: Flag.Boolean("stdin").pipe(Flag.withDescription("Read Payment Payload JSON from standard input")),
  baseUrl: Flag.String("url").pipe(Flag.withDefault(undefined), Flag.withDescription("Facilitator base URL")),
  yes: Flag.Boolean("yes").pipe(Flag.withAlias("y")),
}).pipe(
  Command.withDescription("Settle a payment payload"),
  Command.withHandler(
    Effect.fn(
      function* ({ payload, stdin, yes }) {
        if (stdin && !yes) return yield* new StdinConfirmationRequiredError()
        if (!yes && !(yield* Prompt.Confirm({ message: "Settle this payment?" }))) {
          yield* Console.error("Operation cancelled.")
          return
        }
        yield* Input.read({ input: payload, fromStdin: stdin, name: "payload" }).pipe(
          Effect.flatMap(S.decodeEffect(Payload.PayloadFromJsonString)),
          Effect.flatMap((payload) => Facilitator.settle({ payload })),
          Effect.flatMap(S.encodeEffect(SettleResponseFromJsonString)),
          Effect.andThen(Console.log),
        )
      },
      (effect, { baseUrl }) => Effect.provide(effect, Facilitator.layer({ baseUrl })),
    ),
  ),
)
