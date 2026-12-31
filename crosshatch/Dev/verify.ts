import * as Effect from "effect/Effect"

import { FacilitatorApi } from "../FacilitatorApi/index.ts"
import { handler } from "../util/index.ts"

export const verify = handler({ api: FacilitatorApi, group: "facilitator", endpoint: "verify" }, () =>
  Effect.succeed({ isValid: true }),
)
