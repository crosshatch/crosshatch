import * as Command from "effect/unstable/cli/Command"

import { payloadMake } from "./payload_make.ts"

export const payload = Command.make("payload").pipe(
  Command.withDescription("Create payment payloads"),
  Command.withSubcommands([payloadMake]),
)
