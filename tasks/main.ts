import { NodeServices } from "@effect/platform-node"
import * as Effect from "effect/Effect"
import * as Command from "effect/unstable/cli/Command"

import { foo } from "./foo.ts"

Command.make("crosshatch-tools").pipe(
  Command.withSubcommands([foo]),
  Command.run({ version: "internal" }),
  Effect.provide(NodeServices.layer),
  Effect.runFork,
)
