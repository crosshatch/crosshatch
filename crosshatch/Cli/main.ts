#!/usr/bin/env node

import { NodeRuntime, NodeServices, NodeHttpClient } from "@effect/platform-node"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as Command from "effect/unstable/cli/Command"

import * as ChxNodeServices from "../ChxNodeServices/index.ts"
import { CirqueClient } from "../Cirque/index.ts"
import PackageJson from "../package.json" with { type: "json" }
import { ChxStage } from "../util/index.ts"
import { dev } from "./dev/dev.ts"
import { facilitator } from "./facilitator/facilitator.ts"
import { mnemonic } from "./mnemonic/mnemonic.ts"
import { payload } from "./payload/payload.ts"
import { ramp } from "./ramp/ramp.ts"

Command.make("crosshatch").pipe(
  Command.withSubcommands([dev, payload, facilitator, mnemonic, ramp]),
  Command.run({ version: PackageJson.version }),
  Effect.scoped,
  Effect.provide(
    Layer.mergeAll(
      CirqueClient.layer.pipe(Layer.provideMerge([NodeHttpClient.layerFetch, ChxStage.layer])),
      ChxNodeServices.layer.pipe(Layer.provideMerge(NodeServices.layer)),
    ),
  ),
  NodeRuntime.runMain,
)
