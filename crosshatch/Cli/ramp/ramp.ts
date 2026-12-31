import * as Command from "effect/unstable/cli/Command"

import { rampOnramp } from "./ramp_onramp.ts"

export const ramp = Command.make("ramp").pipe(
  Command.withDescription("Create fiat onramp sessions"),
  Command.withSubcommands([rampOnramp]),
)
