import * as Context from "effect/Context"
import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import { flow, pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"
import type * as Scope from "effect/Scope"

import type { PhysicalAsset } from "./Asset.ts"
import type { Requirements } from "./Requirements.ts"

export type SchemePayload = Record<string, S.Json>

export class CreatePayloadError extends Data.TaggedError("CreatePayloadError")<{ readonly cause?: unknown }> {}

export type Adapt<R> = Effect.Effect<SchemePayload, CreatePayloadError, R>

export interface SchemeConfig {
  readonly accepted: Requirements
  readonly physical: PhysicalAsset
}

export interface SchemeMetadata<T extends S.Top, T2 extends S.Top> {
  readonly known: T
  readonly extra: T2
}

export interface SchemeMetadataResolved<T extends S.Top, T2 extends S.Top> {
  readonly known: T["Type"]
  readonly extra: T2["Type"]
}

export type Service = (config: SchemeConfig) => Effect.Effect<Adapt<never>, S.SchemaError>

export type SchemeAdapter<T extends S.Top, T2 extends S.Top, R> = (
  metadata: SchemeMetadataResolved<T, T2>,
) => (config: SchemeConfig) => Adapt<R>

export type SchemeLayer<Self, Known, Extra> = <
  T extends S.Top & { readonly Type: Known },
  T2 extends S.Top & { readonly Type: Extra },
  R,
>(
  metadata: SchemeMetadata<T, T2>,
  f: SchemeAdapter<T, T2, R>,
) => Layer.Layer<Self, never, Exclude<T2["DecodingServices"] | R, Scope.Scope>>

const TypeId = "~crosshatch/Scheme" as const

export interface Scheme<Self, Id extends string, Known, Extra> extends Context.Service<Self, Service> {
  new (_: never): Context.ServiceClass.Shape<Id, Service>

  readonly [TypeId]: typeof TypeId

  readonly layer: SchemeLayer<Self, Known, Extra>
}

export declare namespace Scheme {
  export type Any = Scheme<any, any, any, any>
}

export const Service =
  <Self, Known, Extra>() =>
  <Id extends string>(id: Id): Scheme<Self, Id, Known, Extra> => {
    const tag = Context.Service<Self, Service>()(id)
    const layer: SchemeLayer<Self, Known, Extra> = <T extends S.Top, T2 extends S.Top, R>(
      metadata: SchemeMetadata<T, T2>,
      f: SchemeAdapter<T, T2, R>,
    ) => {
      const decodeKnown = metadata.known.pipe(S.toType, S.decodeUnknownEffect)
      const decodeExtra = S.decodeEffect(metadata.extra)
      return Layer.effect(
        tag,
        Effect.gen(function* () {
          const context = yield* Effect.context<Exclude<T2["DecodingServices"] | R, Scope.Scope>>()
          const bound = flow(Effect.scoped, Effect.provideContext(context))
          return (config: SchemeConfig) =>
            Effect.all(
              {
                known: decodeKnown(config.physical.metadata),
                extra: decodeExtra(config.accepted.extra),
              },
              { concurrency: "unbounded" },
            ).pipe(
              Effect.map((match) => pipe(config, f(match), bound)),
              bound,
            )
        }),
      )
    }
    return Object.assign(tag, { [TypeId]: TypeId, layer })
  }
