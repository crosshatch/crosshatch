import * as Effect from "effect/Effect"
import * as S from "effect/Schema"
import * as SchemaTransformation from "effect/SchemaTransformation"

import * as CryptoKey from "./CryptoKey.ts"

export type Ed25519PublicKey = typeof Ed25519PublicKey.Type
export const Ed25519PublicKey = CryptoKey.CryptoKey.pipe(S.brand("crosshatch/Crypto/Ed25519PublicKey"))

export const fromBytes = (raw: Uint8Array) =>
  Effect.promise(() => crypto.subtle.importKey("raw", raw.slice(), { name: "Ed25519" }, true, ["verify"])).pipe(
    Effect.map((v) => Ed25519PublicKey.make(v, { disableChecks: true })),
  )

export const Ed25519PublicKeyFromUint8Array = S.Uint8Array.pipe(
  S.decodeTo(
    Ed25519PublicKey,
    SchemaTransformation.transformEffect<CryptoKey, Uint8Array>({
      decode: fromBytes,
      encode: CryptoKey.toBytes,
    }),
  ),
)

export const verify = (params: {
  readonly verifier: Ed25519PublicKey
  readonly signature: Uint8Array
  readonly data: Uint8Array
}) =>
  Effect.promise(() =>
    crypto.subtle.verify({ name: "Ed25519" }, params.verifier, params.signature.slice(), params.data.slice()),
  )
