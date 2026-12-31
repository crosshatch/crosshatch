import * as S from "effect/Schema"

export const brand = S.brand("crosshatch/Address")

export const Address = S.String.pipe(brand)
