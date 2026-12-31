import { BrowserStream } from "@effect/platform-browser"
import * as Context from "effect/Context"
import * as Deferred from "effect/Deferred"
import * as Effect from "effect/Effect"
import * as Exit from "effect/Exit"
import * as Layer from "effect/Layer"
import * as S from "effect/Schema"
import * as Scope from "effect/Scope"
import * as Stream from "effect/Stream"

import { parent } from "./Self.ts"

export class Host extends Context.Service<Host, string>()("crosshatch/widget/Host") {}

export const RequestHostIntroduction = S.TaggedStruct("RequestHostIntroduction", {})

export const HostIntroduction = S.TaggedStruct("HostIntroduction", {})

export const hostListener = Effect.suspend(() =>
  BrowserStream.fromEventListenerWindow("message").pipe(
    Stream.runForEach((event) =>
      Effect.sync(() => {
        if (S.is(RequestHostIntroduction)(event.data)) {
          event.source?.postMessage(HostIntroduction.make({}), { targetOrigin: event.origin })
        }
      }),
    ),
  ),
)

export const layer = Layer.effect(
  Host,
  Effect.gen(function* () {
    const deferred = yield* Deferred.make<string>()
    const scope = yield* Scope.make()
    yield* BrowserStream.fromEventListenerWindow("message").pipe(
      Stream.runForEach(
        Effect.fnUntraced(function* (event) {
          if (S.is(HostIntroduction)(event.data)) {
            yield* Deferred.succeed(deferred, event.origin)
            yield* Scope.close(scope, Exit.void)
          }
        }),
      ),
      Effect.forkScoped,
      Scope.provide(scope),
    )
    parent().postMessage(RequestHostIntroduction.make({}), "*")
    return yield* Deferred.await(deferred)
  }),
)
