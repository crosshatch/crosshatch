import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Command from "effect/unstable/cli/Command"

export const foo = Command.make("foo", {}).pipe(
  Command.withHandler(
    Effect.fn(function* () {
      yield* Console.log("foo")
      yield* Console.log("bar")
    }),
  ),
)
