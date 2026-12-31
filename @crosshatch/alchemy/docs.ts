import * as Alchemy from "alchemy"
import * as Cloudflare from "alchemy/Cloudflare"
import * as Effect from "effect/Effect"

import * as ChxWorker from "./ChxWorker.ts"
import { PrPreviewComment } from "./PrComment.ts"

export const docs = Effect.fnUntraced(function* ({ domain, port }: { readonly domain: string; readonly port: number }) {
  const base = yield* ChxWorker.make({ domain, port })
  const CHX_INTERNAL_STAGE = yield* Alchemy.Stage
  const { url } = yield* Cloudflare.Website.Vocs("Docs", {
    ...base,
    env: {
      CHX_INTERNAL_STAGE,
      CLOUDFLARE: 1,
      VITE_PUBLIC_CHX_INTERNAL_STAGE: CHX_INTERNAL_STAGE,
    },
  })
  yield* PrPreviewComment({ name: "Docs", url })
  return { url }
})
