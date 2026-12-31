import * as Cloudflare from "alchemy/Cloudflare"
import { Facilitator, Payer, Payload, Required, Requirements, PaymentId, ChxRpc, Invoices } from "crosshatch"
import { Eip155Address } from "crosshatch/Eip155"
import { USD } from "crosshatch/Known"
import * as Config from "effect/Config"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"
import * as Rpc from "effect/unstable/rpc/Rpc"
import * as RpcGroup from "effect/unstable/rpc/RpcGroup"
import * as RpcSerialization from "effect/unstable/rpc/RpcSerialization"
import * as RpcServer from "effect/unstable/rpc/RpcServer"

class Api extends ChxRpc.ChxRpcGroup.merge(
  RpcGroup.make(
    Rpc.make("Foo", {
      success: S.String,
    }),
  ),
) {}

export default class ExampleEffectRpc extends Cloudflare.RpcWorker<ExampleEffectRpc>()(
  "ExampleEffectRpc",
  {
    compatibility: {
      date: "2026-02-05",
      flags: ["global_fetch_strictly_public", "nodejs_compat"],
    },
    dev: {
      host: "127.0.0.1",
      port: 4386,
      strictPort: true,
    },
    domain: "example-effect-rpc.crosshatch.dev",
    main: import.meta.url,
    observability: { enabled: true },
    placement: { mode: "smart" },
    schema: Api,
  },
  Effect.gen(function* () {
    const recipient = yield* Config.schema(Eip155Address.Eip155Address, "EIP155_ADDRESS")
    return RpcServer.toHttpEffect(Api).pipe(
      Effect.provide([
        Api.toLayerHandler(
          "Foo",
          Effect.fn(function* () {
            for (let i = 0; i < 60; i++) {
              const required = yield* Required.make`iteration ${i}`.pipe(
                Required.extend(PaymentId.FromMerchant, {
                  id: PaymentId.random(),
                  required: true,
                }),
                Required.accept(
                  Requirements.denomination(USD, {
                    amount: 0.01,
                    recipients: { eip155: { 8453: recipient } },
                  }),
                ),
              )
              const { payload } = yield* Payload.make({ required })
              yield* Facilitator.settle({ payload })
            }
            return "bar"
          }, Effect.orDie),
        ).pipe(
          Layer.provideMerge(
            Payer.layerFromBridge.pipe(Layer.provideMerge(ChxRpc.layer.pipe(Layer.provide(Invoices.layer)))),
          ),
        ),
        RpcSerialization.layerJson,
        Facilitator.layer(),
      ]),
    )
  }),
) {}
