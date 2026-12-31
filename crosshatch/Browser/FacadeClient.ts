import * as Context from "effect/Context"
import * as Layer from "effect/Layer"
import * as RpcClient from "effect/unstable/rpc/RpcClient"

import { FacadeRpcGroup } from "./FacadeRpcGroup.ts"
import * as FacadeWorker from "./FacadeWorker.ts"

export class FacadeClient extends Context.Service<FacadeClient>()("crosshatch/Browser/FacadeClient", {
  make: RpcClient.make(FacadeRpcGroup),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(RpcClient.layerProtocolWorker({ size: 1 }).pipe(Layer.provide(FacadeWorker.layer))),
  )
}
