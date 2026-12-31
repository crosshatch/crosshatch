import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai-compat"
import { ChxHttp } from "crosshatch"
import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as LanguageModel from "effect/unstable/ai/LanguageModel"

import { layerPrelude } from "./layerPrelude.ts"

const layerLanguageModelBlockrun = OpenAiLanguageModel.layer({
  model: "deepseek/deepseek-chat",
}).pipe(
  Layer.provide(
    OpenAiClient.layer({ apiUrl: "https://blockrun.ai/api/v1" }).pipe(
      Layer.provide(ChxHttp.layerClient.pipe(Layer.provide(layerPrelude))),
    ),
  ),
)

LanguageModel.generateText({
  prompt: "Hello from Crosshatch.",
}).pipe(
  Effect.tap((response) => Console.log(response.text)),
  Effect.provide(layerLanguageModelBlockrun),
  Effect.onError(Effect.logError),
  Effect.runFork,
)
