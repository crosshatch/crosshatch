import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import { flow } from "effect/Function"
import * as Redacted from "effect/Redacted"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"
import * as Prompt from "effect/unstable/cli/Prompt"

import * as Mnemonic from "../../Mnemonic.ts"
import { MnemonicStore } from "../../MnemonicStore.ts"
import { DerivedAddresses } from "../../Unified/index.ts"
import * as Input from "./../Input.ts"

export const mnemonicImport = Command.make("import", {
  name: Argument.String("name").pipe(Argument.withDefault("default")),
  stdin: Flag.Boolean("stdin").pipe(Flag.withDescription("Read the mnemonic from standard input instead of prompting")),
  description: Flag.String("description").pipe(Flag.withDefault(undefined)),
}).pipe(
  Command.withDescription("Import and store a mnemonic"),
  Command.withHandler(
    Effect.fn(function* ({ name, stdin, description }) {
      const mnemonic = stdin
        ? yield* Input.stdin.pipe(Effect.map(Mnemonic.fromText))
        : yield* Prompt.Password({ message: "Enter the mnemonic:" }).pipe(
            Effect.map(flow(Redacted.value, Mnemonic.fromText)),
          )
      const store = yield* MnemonicStore
      yield* store.add({ name, mnemonic, description })
      const addresses = yield* DerivedAddresses.fromMnemonic(mnemonic)
      yield* Console.log(JSON.stringify({ name, addresses }, null, 2))
    }),
  ),
)
