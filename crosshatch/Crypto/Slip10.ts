import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as S from "effect/Schema"

import * as Hmac from "./Hmac.ts"

const HARDENED = 0x80000000
const MAX_NON_HARDENED_INDEX = HARDENED - 1
const CURVE = new TextEncoder().encode("ed25519 seed")

const Index = S.Int.check(
  S.isBetween({
    minimum: 0,
    maximum: MAX_NON_HARDENED_INDEX,
  }),
).pipe(S.toType)

export interface Slip10Node {
  readonly privateKeySeed: Uint8Array
  readonly chainCode: Uint8Array
}

const parse = (mac: Uint8Array): Slip10Node => ({
  privateKeySeed: mac.slice(0, 32),
  chainCode: mac.slice(32),
})

export const derive = Effect.fnUntraced(function* (seed: Uint8Array, path: ReadonlyArray<number>) {
  for (const index of path) {
    yield* pipe(index, S.decodeEffect(Index))
  }
  let node = yield* Hmac.digest({ key: CURVE, data: seed.slice(), hash: "SHA-512" }).pipe(Effect.map(parse))
  for (const index of path) {
    const data = new Uint8Array(37)
    data[0] = 0
    data.set(node.privateKeySeed, 1)
    new DataView(data.buffer).setUint32(33, index + HARDENED, false)
    node = yield* Hmac.digest({ key: node.chainCode, data, hash: "SHA-512" }).pipe(Effect.map(parse))
  }
  return node
})
