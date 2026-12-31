import * as S from "effect/Schema"

import { LinkChallengeId } from "./LinkChallengeId.ts"

export type FacadeState = typeof FacadeState.Type
export const FacadeState = S.Struct({
  session: S.TaggedUnion({
    Challenged: { challengeId: LinkChallengeId },
    Linked: {
      // TODO
      // allowanceRemaining
      // addresses
    },
    Rescinded: {},
  }),
})
