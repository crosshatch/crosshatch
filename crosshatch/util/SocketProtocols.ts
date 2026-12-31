import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import { flow } from "effect/Function"
import * as Layer from "effect/Layer"
import * as Option from "effect/Option"
import * as S from "effect/Schema"
import * as SchemaGetter from "effect/SchemaGetter"
import * as Headers from "effect/unstable/http/Headers"
import * as HttpServerRequest from "effect/unstable/http/HttpServerRequest"

export const SocketProtocolsKey = "Sec-WebSocket-Protocol" as const

type SocketProtocols_ = typeof SocketProtocols_.Type
const SocketProtocols_ = S.String.pipe(
  S.decodeTo(S.Array(S.Trim), {
    decode: SchemaGetter.split({ separator: "," }),
    encode: SchemaGetter.transform((arr) => arr.join(",")),
  }),
)

// oxlint-disable-next-line typescript/no-empty-interface
export interface SocketProtocols extends SocketProtocols_ {}

export const SocketProtocols = Object.assign(
  Context.Service<SocketProtocols>()("crosshatch/util/SocketProtocols", {
    make: HttpServerRequest.HttpServerRequest.use(
      flow(
        (v) => v.headers,
        Headers.get(SocketProtocolsKey),
        Option.match({
          onSome: S.decodeEffect(SocketProtocols_),
          onNone: () => Effect.undefined,
        }),
      ),
    ),
  }),
  SocketProtocols_,
)

export const layer = Layer.effect(SocketProtocols, SocketProtocols.make)
