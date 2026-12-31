import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import { flow } from "effect/Function"
import * as Redacted from "effect/Redacted"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"
import * as Prompt from "effect/unstable/cli/Prompt"

import { MnemonicStore } from "../../MnemonicStore.ts"

export const mnemonicReveal = Command.make("reveal", {
  name: Argument.String("name").pipe(Argument.withDefault("default")),
  yes: Flag.Boolean("yes").pipe(Flag.withDefault(false), Flag.withAlias("y")),
}).pipe(
  Command.withDescription("Reveal a stored mnemonic"),
  Command.withHandler(
    Effect.fn(function* ({ name, yes }) {
      if (
        !yes &&
        !(yield* Prompt.Confirm({ message: `Reveal mnemonic "${name}"? It will be printed to standard output.` }))
      ) {
        yield* Console.log("Operation cancelled.")
        return
      }
      const store = yield* MnemonicStore
      yield* store.get(name).pipe(Effect.flatMap(flow(Redacted.value, Console.log)))
    }),
  ),
)
