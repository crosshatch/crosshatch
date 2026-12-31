import * as S from "effect/Schema"
import * as Rpc from "effect/unstable/rpc/Rpc"
import * as RpcGroup from "effect/unstable/rpc/RpcGroup"

import { Bridge, Payload } from "../index.ts"
import { BrowserProposeError } from "./BrowserProposeError.ts"
import { FacadeState } from "./FacadeState.ts"

export class FacadeRpcGroup extends RpcGroup.make(
  Rpc.make("StreamState", {
    success: FacadeState,
    stream: true,
  }),
  Rpc.make("Rescind", {}),
  Rpc.make("CreateTrace", {
    payload: Bridge.TraceConfig,
  }),
  Rpc.make("Propose", {
    payload: Bridge.Proposal,
    success: S.Struct({
      payload: Payload.Payload,
    }),
    error: BrowserProposeError,
  }),
) {}
