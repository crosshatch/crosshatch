import * as Cloudflare from "alchemy/Cloudflare"
import { Required, Requirements, Payload, Facilitator, ChxHttp, PaymentId } from "crosshatch"
import { Eip155Address } from "crosshatch/Eip155"
import * as Known from "crosshatch/Known"
import * as Config from "effect/Config"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as HttpRouter from "effect/unstable/http/HttpRouter"
import * as HttpServerResponse from "effect/unstable/http/HttpServerResponse"

export default class ExampleEffectHttp extends Cloudflare.Worker<ExampleEffectHttp>()(
  "ExampleEffectHttp",
  {
    compatibility: {
      date: "2026-02-05",
      flags: ["global_fetch_strictly_public", "nodejs_compat"],
    },
    dev: {
      host: "127.0.0.1",
      port: 4385,
      strictPort: true,
    },
    domain: "example-effect-http.crosshatch.dev",
    main: import.meta.url,
    observability: { enabled: true },
    placement: { mode: "smart" },
  },
  Effect.gen(function* () {
    const recipient = yield* Config.schema(Eip155Address.Eip155Address, "EIP155_ADDRESS")
    const fetch = HttpRouter.add(
      "GET",
      "/paid",
      Effect.gen(function* () {
        const payload = yield* Payload.Payload
        const accepted = yield* Requirements.denomination(Known.USD, {
          amount: 0.01,
          recipients: { eip155: { 8453: recipient } },
        })
        if (!Payload.isAcceptable(accepted, payload)) {
          const required = yield* Required.make`
          |
          | Description of the charge here.
          |
          | What is this charge for?
          |
          | How does it fit into the current flow?
          |
          `.pipe(
            Required.extend(PaymentId.FromMerchant, {
              id: PaymentId.random(),
              required: true,
            }),
            Required.accept(accepted),
          )
          return yield* ChxHttp.require({ required })
        }
        const settlement = yield* Facilitator.settle({ payload })
        return yield* HttpServerResponse.text("The paid resource.").pipe(ChxHttp.addResponseHeader(settlement))
      }),
    ).pipe(
      Layer.provide([
        ChxHttp.layerMiddleware({
          extensions: [PaymentId.FromMerchant],
        }),
        HttpRouter.cors({
          allowedHeaders: ["*"],
          allowedMethods: ["*"],
          allowedOrigins: ["*"],
          exposedHeaders: ChxHttp.exposedHeaders,
        }),
      ]),
      HttpRouter.toHttpEffect,
      Effect.flatten,
      Effect.provide([Facilitator.layer()]),
      Effect.orDie,
    )
    return { fetch }
  }),
) {}
