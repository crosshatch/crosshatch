import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import * as ErrorReporter from "effect/ErrorReporter"
import { flow, pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as Option from "effect/Option"
import * as S from "effect/Schema"
import * as Struct from "effect/Struct"
import * as FetchHttpClient from "effect/unstable/http/FetchHttpClient"
import * as Headers from "effect/unstable/http/Headers"
import * as HttpRouter from "effect/unstable/http/HttpRouter"
import * as HttpServerRequest from "effect/unstable/http/HttpServerRequest"
import * as HttpServerRespondable from "effect/unstable/http/HttpServerRespondable"
import * as HttpServerResponse from "effect/unstable/http/HttpServerResponse"

import * as Extension from "./Extension.ts"
import { SettleResponseFromBase64JsonString, type SettleResponse } from "./FacilitatorApi/index.ts"
import { Payer } from "./Payer.ts"
import { Payload, PayloadFromBase64JsonString } from "./Payload.ts"
import { type Required, RequiredFromBase64JsonString } from "./Required.ts"

export const PAYMENT_REQUIRED = "payment-required" as const
export const PAYMENT_SIGNATURE = "payment-signature" as const
export const PAYMENT_RESPONSE = "payment-response" as const

export const CROSSHATCH_TRACE_ID = "x-crosshatch-trace-id" as const
export const CROSSHATCH_SPAN_ID = "x-crosshatch-span-id" as const

export const exposedHeaders = [PAYMENT_REQUIRED, PAYMENT_RESPONSE, CROSSHATCH_TRACE_ID, CROSSHATCH_SPAN_ID] as const

export class PaymentRequired
  extends Data.TaggedError("PaymentRequired")<{
    readonly required: Required
    readonly request: HttpServerRequest.HttpServerRequest
  }>
  implements HttpServerRespondable.Respondable
{
  [HttpServerRespondable.symbol]() {
    return Effect.gen({ self: this }, function* () {
      const traceInfo = yield* Effect.currentSpan.pipe(
        Effect.map(
          flow(
            Struct.pick(["traceId", "spanId"]),
            Struct.renameKeys({
              traceId: CROSSHATCH_TRACE_ID,
              spanId: CROSSHATCH_SPAN_ID,
            }),
          ),
        ),
        Effect.catchTags({
          NoSuchElementError: () => Effect.undefined,
        }),
      )
      const required = yield* pipe(this.required, S.encodeEffect(RequiredFromBase64JsonString))
      return HttpServerResponse.empty({
        status: 402,
        headers: { [PAYMENT_REQUIRED]: required, ...traceInfo },
      })
    })
  }

  override readonly [ErrorReporter.ignore] = true

  get methodAndUrl() {
    return `${this.request.method} ${this.request.url}`
  }

  override get message() {
    return `${this._tag} (${this.methodAndUrl}): retry with an attached x402 payment payload`
  }
}

export const require = Effect.fnUntraced(function* ({ required }: { readonly required: Required }) {
  const request = yield* HttpServerRequest.HttpServerRequest
  return yield* new PaymentRequired({ request, required })
})

export const addResponseHeader = (settlement: SettleResponse) => (response: HttpServerResponse.HttpServerResponse) =>
  pipe(
    settlement,
    S.encodeEffect(SettleResponseFromBase64JsonString),
    Effect.map((v) => response.pipe(HttpServerResponse.setHeader(PAYMENT_RESPONSE, v))),
  )

export const layerMiddleware = <X extends ReadonlyArray<Extension.Extension.Any> = []>(
  config?: { readonly extensions: X } | undefined,
) =>
  HttpRouter.middleware<{ readonly provides: Payload | X[number] }>()(
    (effect) =>
      Effect.gen(function* () {
        const { headers } = yield* HttpServerRequest.HttpServerRequest
        const payload = pipe(
          headers,
          Headers.get(PAYMENT_SIGNATURE),
          Option.flatMap(S.decodeUnknownOption(PayloadFromBase64JsonString)),
          Option.getOrUndefined,
        )
        const layer = Layer.mergeAll(
          Layer.empty,
          // oxlint-disable-next-line effecttsgo/missing-layer-context, effecttsgo/any-unknown-in-error-context
          ...((config?.extensions?.map((v) => Extension.layerFromPayload(v, payload)) ?? []) as never as ReadonlyArray<
            Layer.Layer<never>
          >),
        ).pipe(Layer.provideMerge(Layer.succeed(Payload, payload))) as Layer.Layer<X[number] | Payload, S.SchemaError>
        return yield* effect.pipe(Effect.provide(layer))
      }),
    { global: true },
  )

export class PaymentAlreadyAttemptedError extends Data.TaggedError("PaymentAlreadyAttemptedError") {}

export class NoSuchRequiredError extends Data.TaggedError("NoSuchRequiredError") {}

export const layerFetch = Layer.effect(
  FetchHttpClient.Fetch,
  Effect.gen(function* () {
    const payer = yield* Payer
    const fetch = yield* Effect.serviceOption(FetchHttpClient.Fetch).pipe(
      Effect.map(Option.getOrElse(() => globalThis.fetch)),
    )
    return (input, init) =>
      Effect.gen(function* () {
        const request = new Request(input, init)
        const retry = request.clone()
        const response = yield* Effect.promise(() => fetch(request))
        if (response.status !== 402) {
          return response
        }
        if (retry.headers.has(PAYMENT_SIGNATURE)) {
          return yield* new PaymentAlreadyAttemptedError()
        }
        const spanId = response.headers.get(CROSSHATCH_SPAN_ID)
        const traceId = response.headers.get(CROSSHATCH_TRACE_ID)
        const trace = traceId && spanId ? { spanId, traceId } : undefined
        const requiredHeader = response.headers.get(PAYMENT_REQUIRED)
        if (!requiredHeader) {
          return yield* new NoSuchRequiredError()
        }
        const required = yield* pipe(requiredHeader, S.decodeEffect(RequiredFromBase64JsonString))
        const { payload } = yield* payer.createPayload({ required, trace })
        const encoded = yield* pipe(payload, S.encodeEffect(PayloadFromBase64JsonString))
        retry.headers.set(PAYMENT_SIGNATURE, encoded)
        return yield* Effect.promise(() => fetch(retry))
      }).pipe((effect) =>
        // @effect-diagnostics-next-line runEffectInsideEffect:off
        Effect.runPromise(effect, {
          signal: init?.signal ?? undefined,
        }),
      )
  }),
)

export const layerClient = FetchHttpClient.layer.pipe(Layer.provide(layerFetch))
