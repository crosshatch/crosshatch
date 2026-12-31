import * as Context from "effect/Context"
import * as Equal from "effect/Equal"
import * as S from "effect/Schema"

import { ExtensionEnvelopes } from "./Extension.ts"
import { Payer } from "./Payer.ts"
import type { Required } from "./Required.ts"
import { Requirements } from "./Requirements.ts"
import { ResourceInfo } from "./ResourceInfo.ts"
import { Version } from "./Version.ts"

type Payload_ = typeof Payload_.Type
const Payload_ = S.Struct({
  x402Version: Version,
  accepted: Requirements,
  extensions: ExtensionEnvelopes.pipe(S.optional),
  payload: S.JsonObject,
  resource: ResourceInfo.pipe(S.optional),
})

// oxlint-disable-next-line typescript/no-empty-interface
export interface Payload extends Payload_ {}

export const Payload = Object.assign(Context.Service<Payload, Payload | undefined>("crosshatch/Payload"), Payload_)

export type AcceptablePayload = typeof AcceptablePayload.Type
export const AcceptablePayload = Payload.pipe(S.brand("crosshatch/AcceptablePayload"))

export const PayloadJson = S.toCodecJson(Payload)
export const PayloadFromJsonString = S.fromJsonString(PayloadJson)
export const PayloadFromBase64JsonString = S.StringFromBase64.pipe(S.decodeTo(PayloadFromJsonString))

export const make = ({ required }: { readonly required: Required }) =>
  Payer.use((payer) => payer.createPayload({ required }))

export const isAcceptable = (
  accepts: ReadonlyArray<Requirements>,
  payload: Payload | undefined,
): payload is AcceptablePayload =>
  payload !== undefined && accepts.some((requirement) => Equal.equals(requirement, payload.accepted))
