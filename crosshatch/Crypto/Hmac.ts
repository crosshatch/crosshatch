import * as Effect from "effect/Effect"

import type { Hash } from "./Hash.ts"

export const digest = (params: { readonly key: Uint8Array; readonly data: Uint8Array; readonly hash: Hash }) =>
  Effect.promise(() =>
    crypto.subtle.importKey("raw", params.key.slice(), { name: "HMAC", hash: params.hash }, false, ["sign"]),
  ).pipe(
    Effect.flatMap((v) => Effect.promise(() => crypto.subtle.sign("HMAC", v, params.data.slice()))),
    Effect.map((v) => new Uint8Array(v)),
  )
