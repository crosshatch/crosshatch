import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as HttpApiClient from "effect/unstable/httpapi/HttpApiClient"

import { ChxDomain } from "../util/index.ts"
import { CirqueApi } from "./CirqueApi.ts"

export class CirqueClient extends Context.Service<CirqueClient, HttpApiClient.ForApi<typeof CirqueApi>>()(
  "crosshatch/Cirque/CirqueClient",
) {}

export const layer = Layer.effect(
  CirqueClient,
  ChxDomain.ChxDomain.use((domain) => HttpApiClient.make(CirqueApi, { baseUrl: domain.url })).pipe(
    Effect.provide(ChxDomain.layer("cirque.sh")),
  ),
)
