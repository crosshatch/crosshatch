import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import type * as Ref from "effect/Ref"
import * as S from "effect/Schema"

import { X25519PrivateKey } from "./X25519PrivateKey.ts"
import { X25519PublicKey } from "./X25519PublicKey.ts"

const Id = "crosshatch/Crypto/X25519Pair" as const
const TypeId = `~${Id}` as const

type X25519Pair_ = typeof X25519Pair_.Type
const X25519Pair_ = S.Struct({
  [TypeId]: S.tag(TypeId),
  privateKey: X25519PrivateKey,
  publicKey: X25519PublicKey,
})

// oxlint-disable-next-line typescript/no-empty-interface
export interface X25519Pair extends X25519Pair_ {}

export const X25519Pair = Object.assign(Context.Service<X25519Pair, Ref.Ref<X25519Pair | undefined>>()(Id), X25519Pair_)

export const fromNative = (pair: CryptoKeyPair) =>
  X25519Pair.make(
    {
      privateKey: X25519PrivateKey.make(pair.privateKey, { disableChecks: true }),
      publicKey: X25519PublicKey.make(pair.publicKey, { disableChecks: true }),
    },
    { disableChecks: true },
  )

export const random = (config?: { readonly extractable?: boolean | undefined }) =>
  Effect.promise(
    () =>
      crypto.subtle.generateKey({ name: "X25519" }, config?.extractable ?? false, [
        "deriveKey",
        "deriveBits",
        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion
      ]) as Promise<CryptoKeyPair>,
  ).pipe(Effect.map(fromNative))
