import { createServer } from "node:http"

import { NodeHttpServer } from "@effect/platform-node"
import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as UndefinedOr from "effect/UndefinedOr"
import * as HttpRouter from "effect/unstable/http/HttpRouter"
import * as HttpServer from "effect/unstable/http/HttpServer"
import * as HttpServerResponse from "effect/unstable/http/HttpServerResponse"
import * as HttpApiBuilder from "effect/unstable/httpapi/HttpApiBuilder"
import * as HttpApiScalar from "effect/unstable/httpapi/HttpApiScalar"
import * as OtlpLogger from "effect/unstable/observability/OtlpLogger"
import * as OtlpSerialization from "effect/unstable/observability/OtlpSerialization"
import * as OtlpTracer from "effect/unstable/observability/OtlpTracer"

import { FacilitatorApi } from "../FacilitatorApi/index.ts"
import * as PackageJson from "../package.json" with { type: "json" }
import { settle } from "./settle.ts"
import { supported } from "./supported.ts"
import { verify } from "./verify.ts"

export interface DevConfig {
  readonly hostname?: string | undefined
  readonly port?: number | undefined
  readonly otelEndpoint?: string | undefined
}

export const serve = Effect.fnUntraced(function* (config: DevConfig) {
  const context = yield* HttpRouter.serve(
    Layer.mergeAll(
      HttpApiScalar.layer(FacilitatorApi, { path: "/" }),
      Layer.mergeAll(
        HttpApiBuilder.layer(FacilitatorApi, { openapiPath: "/openapi.json" }).pipe(
          Layer.provide(
            HttpApiBuilder.group(FacilitatorApi, "facilitator", (_) => _.handleAll({ supported, verify, settle })),
          ),
        ),
        HttpRouter.add("GET", "/favicon.ico", () => Effect.succeed(HttpServerResponse.empty({ status: 204 }))).pipe(
          Layer.provide(HttpRouter.disableLogger),
        ),
      ).pipe(
        Layer.provide(
          UndefinedOr.match(config.otelEndpoint, {
            onUndefined: () => Layer.empty,
            onDefined: (baseUrl) => {
              const resource = {
                serviceName: "crosshatch-dev",
                serviceVersion: PackageJson.version,
              }
              return Layer.mergeAll(
                OtlpLogger.layer({
                  url: `${baseUrl}/v1/logs`,
                  resource,
                }),
                OtlpTracer.layer({
                  url: `${baseUrl}/v1/traces`,
                  resource,
                }),
              ).pipe(Layer.provide(OtlpSerialization.layerJson))
            },
          }),
        ),
      ),
      HttpRouter.cors({
        allowedHeaders: ["*"],
        allowedMethods: ["*"],
        allowedOrigins: ["*"],
      }),
    ),
  ).pipe(
    Layer.provideMerge(
      NodeHttpServer.layer(createServer, {
        host: config.hostname ?? "127.0.0.1",
        port: config.port ?? 0,
      }),
    ),
    Layer.build,
  )
  const { address } = Context.get(context, HttpServer.HttpServer)
  if (address._tag === "UnixPathAddress") return yield* Effect.die(address)
  const hostname = address.address.toString()
  const { port } = address
  return {
    hostname,
    port,
    url: `http://${hostname.includes(":") ? `[${hostname}]` : hostname}:${port}`,
  }
})
