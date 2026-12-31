import * as Os from "node:os"

import * as Effect from "effect/Effect"
import * as FileSystem from "effect/FileSystem"
import { pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as Path from "effect/Path"
import * as S from "effect/Schema"

import { UserConfig } from "../index.ts"

const UserConfigFromJsonString = S.fromJsonString(UserConfig.UserConfigJson, { space: 2 })

export const layer = Layer.effect(
  UserConfig.UserConfig,
  Effect.gen(function* () {
    const path = yield* Path.Path
    const fs = yield* FileSystem.FileSystem
    const configDir = path.join(Os.homedir(), ".config/crosshatch")
    const configPath = path.join(configDir, "crosshatch.json")

    const get = fs.readFileString(configPath).pipe(
      Effect.flatMap(S.decodeUnknownEffect(UserConfigFromJsonString)),
      Effect.catchReasons("PlatformError", {
        NotFound: () => Effect.succeed({ mnemonics: {} } satisfies UserConfig.UserConfig),
      }),
      Effect.mapError((cause) => new UserConfig.GetUserConfigError({ cause })),
    )

    const set = Effect.fn(
      function* (config: UserConfig.UserConfig) {
        const contents = yield* pipe(config, S.encodeEffect(UserConfigFromJsonString))
        yield* fs.makeDirectory(configDir, { recursive: true })
        const temporary = `${configPath}.tmp`
        yield* fs.writeFileString(temporary, contents)
        yield* fs.rename(temporary, configPath)
      },
      Effect.mapError((cause) => new UserConfig.SetUserConfigError({ cause })),
    )

    const update = (f: (config: UserConfig.UserConfig) => UserConfig.UserConfig) =>
      get.pipe(Effect.map(f), Effect.andThen(set))

    return { get, set, update }
  }),
)
