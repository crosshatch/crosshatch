import * as Layer from "effect/Layer"
import * as ManagedRuntime from "effect/ManagedRuntime"

import * as ChxBrowserServices from "./ChxBrowserServices.ts"

export const memoMap = Layer.makeMemoMapUnsafe()

export const ChxBrowserRuntime = ManagedRuntime.make(ChxBrowserServices.layer, { memoMap })
