import * as Effect from "effect/Effect"
import * as FileSystem from "effect/FileSystem"
import * as Layer from "effect/Layer"
import * as Path from "effect/Path"
import * as Etag from "effect/unstable/http/Etag"
import * as HttpPlatform from "effect/unstable/http/HttpPlatform"
import * as HttpRouter from "effect/unstable/http/HttpRouter"
import * as HttpServerResponse from "effect/unstable/http/HttpServerResponse"
import type * as HttpApi from "effect/unstable/httpapi/HttpApi"
import type * as HttpApiEndpoint from "effect/unstable/httpapi/HttpApiEndpoint"
import type * as HttpApiGroup from "effect/unstable/httpapi/HttpApiGroup"

import { ChxDomain } from "./ChxDomain.ts"

type GroupsOf<Api extends HttpApi.Constraint> = Api extends HttpApi.HttpApi<any, infer Groups> ? Groups : never
type EndpointsOf<
  Api extends HttpApi.Constraint,
  GroupIdentifier extends HttpApiGroup.Identifier<GroupsOf<Api>>,
> = HttpApiGroup.Endpoints<HttpApiGroup.WithIdentifier<GroupsOf<Api>, GroupIdentifier>>

export const handler = <
  Api extends HttpApi.Constraint,
  GroupIdentifier extends HttpApiGroup.Identifier<GroupsOf<Api>>,
  EndpointIdentifier extends HttpApiEndpoint.Identifier<EndpointsOf<Api, GroupIdentifier>>,
  R,
>(
  _target: {
    readonly api: Api
    readonly group: GroupIdentifier
    readonly endpoint: EndpointIdentifier
  },
  handle: HttpApiEndpoint.HandlerWithIdentifier<EndpointsOf<Api, GroupIdentifier>, EndpointIdentifier, never, R>,
) => handle

export const layerApiCommon = Layer.mergeAll(
  ChxDomain.pipe(
    Effect.map((domain) =>
      HttpRouter.cors({
        allowedHeaders: ["*"],
        allowedMethods: ["*"],
        allowedOrigins: [domain.url],
      }),
    ),
    Layer.unwrap,
  ),
  Etag.layer,
  Path.layer,
  HttpPlatform.layer.pipe(Layer.provideMerge(FileSystem.layerNoop({}))),
)

export const layerHealth = HttpRouter.add("GET", "/health", () => Effect.succeed(HttpServerResponse.text("ok")))
