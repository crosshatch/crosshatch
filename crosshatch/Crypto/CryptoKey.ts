import * as Effect from "effect/Effect"
import * as Encoding from "effect/Encoding"
import { flow } from "effect/Function"
import * as S from "effect/Schema"

export const toBytes = (key: CryptoKey) =>
  Effect.promise(() => crypto.subtle.exportKey("raw", key)).pipe(Effect.map((v) => new Uint8Array(v)))

export const encodeHex = flow(toBytes, Effect.map(Encoding.encodeHex))

export const CryptoKey = S.instanceOf(globalThis.CryptoKey)
  .annotate({ identifier: "CryptoKey" })
  .pipe(S.brand("crosshatch/Crypto/CryptoKey"))
