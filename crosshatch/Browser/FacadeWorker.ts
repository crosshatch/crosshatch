import { BrowserWorker, BrowserStream } from "@effect/platform-browser"
import type * as Cause from "effect/Cause"
import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import * as Fiber from "effect/Fiber"
import * as Layer from "effect/Layer"
import * as Record from "effect/Record"
import * as Schedule from "effect/Schedule"
import * as S from "effect/Schema"
import * as Stream from "effect/Stream"

import { ChxDomain } from "../util/index.ts"
import { Host } from "../widget/index.ts"
import { FacadeIntroduction, RequestFacadeIntroduction } from "./handshake.ts"

export class FacadeWorkerError extends Data.TaggedError("FacadeWorkerError")<{
  readonly cause: Cause.NoSuchElementError
}> {}

export const layer = Effect.gen(function* () {
  yield* Host.hostListener.pipe(Effect.forkScoped)
  const { url } = yield* ChxDomain.ChxDomain
  const fiber = yield* BrowserStream.fromEventListenerWindow("message").pipe(
    Stream.filter((event) => event.origin.startsWith(url) && S.is(RequestFacadeIntroduction)(event.data)),
    Stream.take(1),
    Stream.runDrain,
    Effect.forkScoped,
  )
  const iframe = document.createElement("iframe")
  Object.assign(iframe, {
    id: "crosshatch-enclave",
    height: 1,
    sandbox: "allow-scripts allow-same-origin",
    src: `${url}/enclave`,
    width: 1,
  })
  Object.assign(iframe.style, { cssText })
  document.body.appendChild(iframe)
  yield* Fiber.join(fiber)
  const context = yield* Effect.fromNullishOr(iframe.contentWindow).pipe(
    Effect.mapError((cause) => new FacadeWorkerError({ cause })),
  )
  const { port1, port2 } = new MessageChannel()
  context.postMessage(FacadeIntroduction.make({}), url, [port2])
  yield* Effect.addFinalizer(() => Effect.sync(() => iframe.remove()))
  return BrowserWorker.layer(() => port1)
}).pipe(
  Effect.retry({
    schedule: Schedule.exponential("100 millis", 2).pipe(Schedule.jittered, Schedule.upTo({ times: 6 })),
    while: (error) => error._tag === "FacadeWorkerError",
  }),
  Layer.unwrap,
)

const cssText = Record.toEntries({
  border: 0,
  bottom: "-1px",
  clipPath: "inset(50%)",
  left: "-1px",
  opacity: 0,
  overflow: "hidden",
  padding: 0,
  pointerEvents: "none",
  position: "absolute",
})
  .map(([k, v]) => `${k}: ${v};`)
  .join(" ")
