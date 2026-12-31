import * as Array from "effect/Array"
import * as Context from "effect/Context"
import * as Data from "effect/Data"
import type * as Duration from "effect/Duration"
import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"
import * as HttpApiError from "effect/unstable/httpapi/HttpApiError"
import * as Socket from "effect/unstable/socket/Socket"

import { ensureRef, SocketProtocols } from "../util/index.ts"
import * as Ed25519Pair from "./Ed25519Pair.ts"
import * as Ed25519PrivateKey from "./Ed25519PrivateKey.ts"
import * as Ed25519PublicKey from "./Ed25519PublicKey.ts"

const TypeId = "~crosshatch/Crypto/SocketSignature" as const

const ProtocolKey = "x-crosshatch-signature" as const

export type Service<A extends S.Top> = [
  | undefined
  | {
      readonly signer: Ed25519PublicKey.Ed25519PublicKey
      readonly input: string
      readonly payload: A["Type"]
      readonly signature: Uint8Array
    },
][0]

export interface Signature<Self, Id extends string, A extends S.Top> extends Context.Service<Self, Service<A>> {
  new (_: never): Context.ServiceClass.Shape<Id, Service<A>>

  readonly [TypeId]: typeof TypeId

  readonly payload: A
}

export const Service =
  <Self>() =>
  <Id extends string, A extends S.Top>(id: Id, payload: A): Signature<Self, Id, A> => {
    const tag = Context.Service<Self, Service<A>>()(id)
    return Object.assign(tag, { [TypeId]: TypeId, payload })
  }

export const ProtocolFromBase64UrlJsonString = S.StringFromBase64Url.pipe(
  S.decodeTo(
    S.Struct({
      signer: Ed25519PublicKey.Ed25519PublicKeyFromUint8Array,
      input: S.String,
      signature: S.Uint8Array,
    }).pipe(S.toCodecJson, S.fromJsonString),
  ),
)

export class MissingSignatureProtocolError extends Data.TaggedError("MissingSignatureProtocolError") {}

export const layer = <Self, Id extends string, A extends S.Top>(signedPayload: Signature<Self, Id, A>) =>
  Layer.effect(
    signedPayload,
    Effect.gen(function* () {
      const protocols = yield* SocketProtocols.SocketProtocols
      if (!protocols) return
      const protocolI = protocols.indexOf(ProtocolKey)
      if (protocolI === -1) return
      const protocol = protocols[protocolI + 1]
      if (!protocol) {
        return yield* new MissingSignatureProtocolError()
      }
      const { signer, input, signature } = yield* pipe(protocol, S.decodeEffect(ProtocolFromBase64UrlJsonString))
      const verified = yield* Ed25519PublicKey.verify({
        verifier: signer,
        signature,
        data: new TextEncoder().encode(input),
      })
      if (!verified) {
        return yield* HttpApiError.Unauthorized.make()
      }
      return yield* pipe(
        input,
        signedPayload.payload.pipe(S.toCodecJson, S.fromJsonString, S.decodeEffect),
        Effect.map((payload) => ({ signer, payload, input, signature })),
      )
    }),
  )

export const makeSocket = Effect.fn("SocketSignature.makeSocket")(function* <
  Self,
  Id extends string,
  A extends S.Top,
>(params: {
  readonly url: string
  readonly signedPayload: Signature<Self, Id, A>
  readonly payload: A["Type"]
  readonly openTimeout?: Duration.Input | undefined
  readonly protocols?: string | Array<string> | undefined
}) {
  const { privateKey, publicKey } = yield* Ed25519Pair.Ed25519Pair.pipe(ensureRef)
  const input = yield* pipe(
    params.payload,
    params.signedPayload.payload.pipe(S.toCodecJson, S.fromJsonString, S.encodeEffect),
  )
  const signature = yield* Ed25519PrivateKey.sign(privateKey, new TextEncoder().encode(input))
  const protocol = yield* pipe({ input, signature, signer: publicKey }, S.encodeEffect(ProtocolFromBase64UrlJsonString))
  return yield* Socket.makeWebSocket(params.url, {
    openTimeout: params.openTimeout,
    protocols: [ProtocolKey, protocol, ...(params.protocols ? Array.ensure(params.protocols) : [])],
  })
})
