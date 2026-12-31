import * as Effect from "effect/Effect"
import { flow } from "effect/Function"
import * as Option from "effect/Option"
import * as Schema from "effect/Schema"
import * as Command from "effect/unstable/cli/Command"
import * as Flag from "effect/unstable/cli/Flag"

import * as Dev from "../../Dev/index.ts"

export const dev = Command.make("dev", {
  hostname: Flag.String("hostname").pipe(Flag.withDefault(undefined)),
  port: Flag.Int("port").pipe(Flag.withDefault(undefined)),
  otelEndpoint: Flag.String("otel-endpoint").pipe(
    Flag.withSchema(Schema.URLFromString),
    Flag.optional,
    Flag.withDescription("Export dev server logs and traces to an OTLP/HTTP endpoint"),
    Flag.map(
      flow(
        Option.map((v) => v.href),
        Option.getOrUndefined,
      ),
    ),
  ),
}).pipe(
  Command.withDescription("Run the local Crosshatch development server"),
  Command.withHandler((config) => Dev.serve(config).pipe(Effect.andThen(Effect.never))),
)
