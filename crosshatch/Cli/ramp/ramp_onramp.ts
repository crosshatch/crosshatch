import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as S from "effect/Schema"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"

import { AccountId } from "../../AccountId.ts"
import * as Amount from "../../Amount.ts"
import { CirqueClient } from "../../Cirque/index.ts"
import { Eip155Address } from "../../Eip155/index.ts"
import { MnemonicStore } from "../../index.ts"
import * as Mnemonic from "../../Mnemonic.ts"
import { Reference } from "../../Reference.ts"
import { BrowserLauncher } from "../../widget/index.ts"

export const rampOnramp = Command.make("onramp", {
  mnemonic: Flag.String("mnemonic").pipe(Flag.withDefault(undefined), Flag.withDescription("Stored mnemonic name")),
  chain: Flag.String("chain").pipe(
    Flag.withDefault(undefined),
    Flag.withDescription("EIP-155 chain reference (e.g., 8453 for Base)"),
  ),
  amount: Flag.Int("amount").pipe(Flag.withDescription("Positive integer fiat amount")),
  provider: Flag.Literals("provider", ["Coinbase"] /* TODO: use `Providers` from `Cirque` */).pipe(
    Flag.withDefault("Coinbase"),
  ),
}).pipe(
  Command.withDescription("Create an onramp URL for a stored mnemonic"),
  Command.withHandler(
    Effect.fn(
      function* ({ amount, chain }) {
        const chainRef = chain === undefined ? Reference.make("8453") : yield* pipe(chain, S.decodeEffect(Reference))
        const mnemonic = yield* Mnemonic.Mnemonic
        const address = yield* Eip155Address.fromMnemonic(mnemonic)
        const recipient = AccountId.make(`eip155:${chainRef}:${address}`, { disableChecks: true })
        const cirque = yield* CirqueClient.CirqueClient
        yield* cirque.ramp
          .onramp({
            payload: {
              provider: "Coinbase",
              amount: yield* Amount.from(amount),
              recipient,
            },
          })
          .pipe(
            Effect.map((v) => v.url),
            Effect.flatMap(BrowserLauncher.open),
          )
      },
      (effect, config) => Effect.provide(effect, MnemonicStore.layerMnemonicFromName(config.mnemonic)),
    ),
  ),
)
