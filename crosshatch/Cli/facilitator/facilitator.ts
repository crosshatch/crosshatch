import * as Command from "effect/unstable/cli/Command"

import { facilitatorSettle } from "./facilitator_settle.ts"
import { facilitatorSupported } from "./facilitator_supported.ts"
import { facilitatorVerify } from "./facilitator_verify.ts"

export const facilitator = Command.make("facilitator").pipe(
  Command.withDescription("Interact with an x402 facilitator"),
  Command.withSubcommands([facilitatorSupported, facilitatorVerify, facilitatorSettle]),
)
