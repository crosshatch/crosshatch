import * as Context from "effect/Context"
import * as Deferred from "effect/Deferred"
import * as Effect from "effect/Effect"
import { flow } from "effect/Function"
import * as Layer from "effect/Layer"
import * as Semaphore from "effect/Semaphore"
import * as Stream from "effect/Stream"
import * as SubscriptionRef from "effect/SubscriptionRef"

import { FacadeClient } from "./FacadeClient.ts"
import type { FacadeState } from "./FacadeState.ts"

export class FacadeStateRef extends Context.Service<FacadeStateRef>()("crosshatch/Browser/FacadeStateRef", {
  make: Effect.gen(function* () {
    const task = yield* Semaphore.make(1).pipe(Effect.map((v) => Semaphore.withPermits(v, 1)))
    const initialDeferred = yield* Deferred.make<FacadeState>()
    const facade = yield* FacadeClient
    yield* facade.StreamState().pipe(
      Stream.runForEach(
        flow(
          (v) =>
            Deferred.isDone(initialDeferred).pipe(
              Effect.flatMap((done) => (done ? SubscriptionRef.set(ref, v) : Deferred.succeed(initialDeferred, v))),
            ),

          task,
        ),
      ),
      Effect.forkScoped,
    )
    const initial = yield* Deferred.await(initialDeferred)
    const ref = yield* SubscriptionRef.make(initial)
    return ref
  }),
}) {
  static readonly layer = Layer.effect(this, this.make)
}
