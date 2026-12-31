import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Argument from "effect/unstable/cli/Argument"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"

import * as Mnemonic from "../../Mnemonic.ts"
import { MnemonicStore } from "../../MnemonicStore.ts"
import { DerivedAddresses } from "../../Unified/index.ts"

export const mnemonicAdd = Command.make("add", {
  name: Argument.String("name").pipe(Argument.withDefault("default")),
  description: Flag.String("description").pipe(Flag.withDefault(undefined)),
}).pipe(
  Command.withDescription("Generate and store a mnemonic"),
  Command.withHandler(
    Effect.fn(function* ({ name, description }) {
      const mnemonic = yield* Mnemonic.random
      const store = yield* MnemonicStore
      yield* store.add({ name, mnemonic, description })
      yield* Console.log(
        JSON.stringify(
          {
            name,
            addresses: yield* DerivedAddresses.fromMnemonic(mnemonic),
          },
          null,
          2,
        ),
      )
    }),
  ),
)
