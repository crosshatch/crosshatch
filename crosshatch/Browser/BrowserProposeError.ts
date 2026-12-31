import * as S from "effect/Schema"

import { PrerequisitesUnmetError } from "./Prerequisite.ts"

export const BrowserProposeError = S.Union([PrerequisitesUnmetError])
