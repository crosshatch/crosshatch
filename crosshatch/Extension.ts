import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import { flow, pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"
import type * as Scope from "effect/Scope"

import type { Payload } from "./Payload.ts"
import type { Required } from "./Required.ts"
import type { Requirements } from "./Requirements.ts"
import type { SchemePayload } from "./Scheme.ts"

const TypeId = "~crosshatch/Extension" as const

export type ExtensionEnvelopes = typeof ExtensionEnvelopes.Type
export const ExtensionEnvelopes = S.Record(
  S.String,
  S.Struct({
    info: S.Json,
    schema: S.Json,
  }),
)

export type Service<Enrichment extends S.Top> = Enrichment["Type"] | undefined

export interface Extension<
  Self,
  Id extends string,
  Identifier extends string,
  Info extends Extension.Info,
  Enrichment extends Extension.Enrichment<Info>,
> extends Context.Service<Self, Service<Enrichment>> {
  new (_: never): Context.ServiceClass.Shape<Id, Service<Enrichment>>

  readonly [TypeId]: typeof TypeId

  readonly identifier: Identifier

  readonly info: Info

  readonly enrichment: Enrichment

  readonly decodeRequired: (required: Required) => Effect.Effect<Info["Type"], S.SchemaError, Info["DecodingServices"]>

  readonly decodePayload: (
    payload: Payload,
  ) => Effect.Effect<Enrichment["Type"], S.SchemaError, Enrichment["DecodingServices"]>
}

export declare namespace Extension {
  export type Info = S.Top & { readonly DecodingServices: never }

  export type Enrichment<T extends S.Top> = S.Top & {
    readonly Type: T["Type"]
    readonly EncodingServices: never
  }

  export type Any = Extension<any, string, string, Info, Enrichment<Info>>
}

export const Service =
  <Self>() =>
  <
    Id extends string,
    Identifier extends string,
    Info extends Extension.Info,
    Enrichment extends Extension.Enrichment<Info>,
  >(
    id: Id,
    definition: {
      readonly identifier: Identifier
      readonly info: Info
      readonly enrichment: Enrichment
    },
  ): Extension<Self, Id, Identifier, Info, Enrichment> => {
    const tag = Context.Service<Self, Service<Enrichment>>()(id)
    const { identifier, info, enrichment } = definition

    const decodeRequired = (required: Required) =>
      pipe(required.extensions?.[identifier]?.info, info.pipe(S.toCodecJson, S.decodeUnknownEffect))

    const decodePayload = (payload: Payload) =>
      pipe(payload.extensions?.[identifier]?.info, enrichment.pipe(S.toCodecJson, S.decodeUnknownEffect))

    return Object.assign(tag, {
      [TypeId]: TypeId,
      ...definition,
      decodeRequired,
      decodePayload,
    })
  }

export const layerFromPayload = <
  Self,
  Id extends string,
  Identifier extends string,
  Info extends Extension.Info,
  Enrichment extends Extension.Enrichment<Info>,
>(
  extension: Extension<Self, Id, Identifier, Info, Enrichment>,
  payload: Payload | undefined,
): Layer.Layer<Self, S.SchemaError, Exclude<Enrichment["DecodingServices"], Scope.Scope>> =>
  Layer.effect(
    extension,
    Effect.gen(function* () {
      const info = payload?.extensions?.[extension.identifier]?.info
      if (info) {
        return yield* pipe(info, extension.enrichment.pipe(S.toCodecJson, S.decodeEffect))
      }
      return
    }),
  )

export interface ExtensionHandlerConfig<Info extends S.Top> {
  readonly info: Info["Type"]
  readonly payload: SchemePayload
  readonly accepted: Requirements
  readonly required: Required
}

export class ExtensionRegistry extends Context.Reference<
  Map<Extension.Any, (payload: ExtensionHandlerConfig<any>) => Effect.Effect<unknown>>
>("crosshatch/ExtensionRegistry", {
  defaultValue: () => new Map(),
}) {}

export const layerHandler = Effect.fnUntraced(function* <
  Self,
  Id extends string,
  Identifier extends string,
  Info extends Extension.Info,
  Enrichment extends Extension.Enrichment<Info>,
  R,
>(
  extension: Extension<Self, Id, Identifier, Info, Enrichment>,
  f: (payload: ExtensionHandlerConfig<Info>) => Effect.Effect<Enrichment["Type"], never, R>,
) {
  const registry = yield* ExtensionRegistry
  const context = yield* Effect.context<R>()
  registry.set(extension, flow(f, Effect.provideContext(context), Effect.scoped))
  return Layer.empty
}, Layer.unwrap)
