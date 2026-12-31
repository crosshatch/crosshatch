import * as S from "effect/Schema"

/** CAIP-2 reference — identifies a chain within a namespace. */
export type Reference = typeof Reference.Type
export const Reference = S.String.check(S.isPattern(/^[-_a-zA-Z0-9]{1,32}$/u)).pipe(S.brand("crosshatch/Reference"))
