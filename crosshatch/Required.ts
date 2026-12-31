import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as S from "effect/Schema"

import { type Extension, ExtensionEnvelopes } from "./Extension.ts"
import { Requirements, type RequirementsLike } from "./Requirements.ts"
import { ResourceInfo } from "./ResourceInfo.ts"
import { stringRaw } from "./util/index.ts"
import { Version } from "./Version.ts"

export type Required = typeof Required.Type
export const Required = S.Struct({
  x402Version: Version,
  resource: ResourceInfo,
  accepts: S.Array(Requirements),
  error: S.String.pipe(S.optional),
  extensions: ExtensionEnvelopes.pipe(S.optional),
})

export const RequiredJson = S.toCodecJson(Required)
export const RequiredFromJsonString = S.fromJsonString(RequiredJson)
export const RequiredFromBase64JsonString = S.StringFromBase64.pipe(S.decodeTo(RequiredFromJsonString))

export class RequiredUrl extends Context.Reference<string | undefined>("crosshatch/RequiredUrl", {
  defaultValue: () => undefined,
}) {}

export const make = (template?: TemplateStringsArray | string, ...substitutions: ReadonlyArray<unknown>) =>
  RequiredUrl.pipe(
    Effect.map(
      (url) =>
        ({
          accepts: [],
          x402Version: 2,
          resource: {
            url,
            ...(template && {
              description: stringRaw(template, substitutions),
            }),
          },
        }) satisfies Required,
    ),
  )

export const accept =
  (...acceptsInputs: ReadonlyArray<RequirementsLike>) =>
  <E, R>(effect: Effect.Effect<Required, E, R>): Effect.Effect<Required, E | S.SchemaError, R> =>
    Effect.flatMap(effect, (required) =>
      Effect.forEach(acceptsInputs, (v) => (Effect.isEffect(v) ? v : Effect.succeed(v))).pipe(
        Effect.map((accepts) => ({ ...required, accepts: accepts.flat() })),
      ),
    )

export const extend =
  <
    Self,
    K extends string,
    Name extends string,
    ExtensionPayload extends Extension.Info,
    Enrichment extends Extension.Enrichment<ExtensionPayload>,
  >(
    extension: Extension<Self, K, Name, ExtensionPayload, Enrichment>,
    payload: ExtensionPayload["Type"],
  ) =>
  <E, R>(
    effect: Effect.Effect<Required, E, R>,
  ): Effect.Effect<Required, E | S.SchemaError, R | ExtensionPayload["EncodingServices"]> =>
    Effect.flatMap(effect, (required) =>
      Effect.all(
        {
          schema: extension.info.pipe(S.toJsonSchemaDocument, S.encodeUnknownEffect(S.Json)),
          info: pipe(payload, extension.info.pipe(S.toCodecJson, S.encodeEffect)),
        },
        { concurrency: "unbounded" },
      ).pipe(
        Effect.map((envelope) => ({
          ...required,
          extensions: {
            ...required.extensions,
            [extension.identifier]: envelope,
          },
        })),
      ),
    )
