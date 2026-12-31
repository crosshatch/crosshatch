import type { Mutable } from "effect/Types"

export const mutable = <T>(value: T): T extends ReadonlyArray<infer U> ? Array<U> : Mutable<T> => value as never
