import { platform } from "node:process"

import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import * as Match from "effect/Match"
import * as ChildProcess from "effect/unstable/process/ChildProcess"
import * as ChildProcessSpawner from "effect/unstable/process/ChildProcessSpawner"

export class NoSuchBrowserOpenCommandError extends Data.TaggedError("NoSuchBrowserOpenCommandError") {}

export const open = Effect.fnUntraced(function* (url: string) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
  const program = Match.value(platform).pipe(
    Match.when("darwin", () => "open"),
    Match.when("win32", () => "explorer.exe"),
    Match.orElse(() => "xdg-open"),
  )
  yield* spawner.exitCode(ChildProcess.make(program, [url])).pipe(
    Effect.catchReasons("PlatformError", {
      NotFound: () => new NoSuchBrowserOpenCommandError(),
    }),
  )
})
