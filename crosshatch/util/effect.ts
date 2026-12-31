import * as Effect from "effect/Effect"
import * as Struct from "effect/Struct"

export const get = <A extends object, K extends keyof A>(key: K) => Effect.map(Struct.get<A, K>(key))

export const nonNullable = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(Effect.flatMap(Effect.fromNullishOr))
