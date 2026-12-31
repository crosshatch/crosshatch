import * as Effect from "effect/Effect"
import * as Record from "effect/Record"
import * as Struct from "effect/Struct"

import type { Denomination } from "../Asset.ts"
import { ChainId } from "../ChainId.ts"
import { FacilitatorApi } from "../FacilitatorApi/index.ts"
import * as Known from "../Known/index.ts"
import { handler } from "../util/index.ts"

export const supported = handler({ api: FacilitatorApi, group: "facilitator", endpoint: "supported" }, () =>
  Effect.succeed({
    kinds: Record.values(Known).flatMap((denomination: Denomination) =>
      Record.values(denomination).flatMap((logicalAsset) =>
        Record.toEntries(logicalAsset).flatMap(([namespace, references]) =>
          Record.toEntries(references).map(([reference, physical]) => ({
            x402Version: 2,
            scheme: "exact",
            network: ChainId.make(`${namespace}:${reference}`, { disableChecks: true }),
            extra: Struct.pick(physical, ["asset", "name", "version"]),
          })),
        ),
      ),
    ),
    extensions: [],
    signers: {
      "eip155:*": ["0x0000000000000000000000000000000000000001"],
      "solana:*": ["11111111111111111111111111111111"],
    },
  }),
)
