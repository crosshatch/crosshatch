import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"
import * as Prompt from "effect/unstable/cli/Prompt"

import { MnemonicStore } from "../../MnemonicStore.ts"

export const mnemonicRemove = Command.make("remove", {
  name: Argument.String("name").pipe(Argument.withDefault("default")),
  yes: Flag.Boolean("yes").pipe(Flag.withAlias("y")),
}).pipe(
  Command.withDescription("Remove a stored mnemonic"),
  Command.withHandler(
    Effect.fn(function* ({ name, yes }) {
      if (!yes && !(yield* Prompt.Confirm({ message: `Remove mnemonic "${name}"?` }))) {
        yield* Console.log("Operation cancelled.")
        return
      }
      const store = yield* MnemonicStore
      yield* store.remove(name)
    }),
  ),
)
