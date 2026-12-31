import * as Effect from "effect/Effect"

import { FacilitatorApi } from "../FacilitatorApi/index.ts"
import { handler } from "../util/index.ts"

export const settle = handler({ api: FacilitatorApi, group: "facilitator", endpoint: "settle" }, (request) =>
  Effect.succeed({
    success: true,
    transaction: "0x0000000000000000000000000000000000000000000000000000000000000000",
    network: request.payload.paymentRequirements.network,
  }),
)
