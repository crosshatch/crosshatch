import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as PubSub from "effect/PubSub"
import * as S from "effect/Schema"
import * as Stream from "effect/Stream"
import * as Rpc from "effect/unstable/rpc/Rpc"
import * as RpcGroup from "effect/unstable/rpc/RpcGroup"

import * as Bridge from "./Bridge.ts"
import { PaymentId } from "./Extensions/index.ts"
import * as Invoices from "./Invoices.ts"
import { Payload } from "./Payload.ts"

export type ChxEvent = typeof ChxEvent.Type
export const ChxEvent = S.TaggedUnion({
  CreateTrace: { config: Bridge.TraceConfig },
  Propose: { proposal: Bridge.Proposal },
})

export class ChxEvents extends Context.Service<ChxEvents, PubSub.PubSub<ChxEvent>>()("crosshatch/ChxRpc/ChxEvents") {}

export class SendPaymentError extends S.TaggedError<SendPaymentError>()("SendPaymentError", {
  cause: S.Unknown.pipe(S.optional),
}) {}

export class ChxRpcGroup extends RpcGroup.make(
  Rpc.make("crosshatch_StreamEvents", {
    success: ChxEvent,
    stream: true,
  }),
  Rpc.make("crosshatch_SendPayment", {
    payload: S.Struct({
      payload: Payload,
    }),
    success: S.Void,
    error: SendPaymentError,
  }),
) {}

export const layer = Layer.mergeAll(
  Layer.effect(
    Bridge.Bridge,
    Effect.gen(function* () {
      const invoices = yield* Invoices.Invoices
      const events = yield* ChxEvents
      return {
        createTrace: (config) => PubSub.publish(events, ChxEvent.cases.CreateTrace.make({ config })),
        propose: Effect.fnUntraced(
          function* (proposal) {
            const { id } = yield* PaymentId.FromMerchant.decodeRequired(proposal.required)
            yield* invoices.add(proposal.required.accepts, id)
            yield* PubSub.publish(events, ChxEvent.cases.Propose.make({ proposal }))
            return yield* invoices.await(id).pipe(Effect.map((payload) => ({ payload })))
          },
          Effect.mapError((cause) => Bridge.ProposeError.make({ cause })),
        ),
      }
    }),
  ),
  ChxRpcGroup.toLayer({
    crosshatch_StreamEvents: () => ChxEvents.pipe(Effect.map(Stream.fromPubSub), Stream.unwrap),
    crosshatch_SendPayment: Effect.fnUntraced(
      function* ({ payload }) {
        const invoices = yield* Invoices.Invoices
        const id = yield* PaymentId.FromMerchant.decodePayload(payload).pipe(
          Effect.flatMap((enrichment) => Effect.fromNullishOr(enrichment.id)),
        )
        yield* invoices.resolve(id, payload)
      },
      Effect.mapError((cause) => SendPaymentError.make({ cause })),
    ),
  }),
).pipe(Layer.provideMerge([Layer.effect(ChxEvents, PubSub.unbounded())]))
