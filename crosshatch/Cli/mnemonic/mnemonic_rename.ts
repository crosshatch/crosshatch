import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"
import * as Prompt from "effect/unstable/cli/Prompt"

import { MnemonicStore } from "../../MnemonicStore.ts"

export const mnemonicRename = Command.make("rename", {
  from: Argument.String("from"),
  to: Argument.String("to"),
  yes: Flag.Boolean("yes").pipe(Flag.withAlias("y")),
}).pipe(
  Command.withDescription("Rename a stored mnemonic"),
  Command.withHandler(
    Effect.fn(function* ({ from, to, yes }) {
      if (!yes && !(yield* Prompt.Confirm({ message: `Rename mnemonic "${from}" to "${to}"?` }))) {
        yield* Console.log("Operation cancelled.")
        return
      }
      const store = yield* MnemonicStore
      yield* store.rename(from, to)
    }),
  ),
)
