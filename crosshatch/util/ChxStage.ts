import * as Config from "effect/Config"
import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"

export type Stage = `dev_${string}` | `staging-${number}` | "prod"
export const Stage = S.Union([
  S.TemplateLiteral(["dev_", S.String]),
  S.TemplateLiteral(["staging-", S.Finite]),
  S.Literal("prod"),
])

export class ChxStage extends Context.Service<ChxStage, Stage>()("crosshatch/util/ChxStage") {}

export const layer = Layer.effect(
  ChxStage,
  Effect.gen(function* () {
    let stage = (
      import.meta as {
        readonly env?: undefined | { readonly VITE_PUBLIC_CHX_INTERNAL_STAGE?: string | undefined }
      }
    ).env?.VITE_PUBLIC_CHX_INTERNAL_STAGE
    stage ??= yield* Config.String("CHX_INTERNAL_STAGE")
    return yield* pipe(stage, S.decodeUnknownEffect(Stage))
  }).pipe(Effect.orElseSucceed(() => "prod" as const)),
)
