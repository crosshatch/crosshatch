import * as Layer from "effect/Layer"
import * as Atom from "effect/unstable/reactivity/Atom"

export const memoMap = Layer.makeMemoMapUnsafe()

export const runtime = Atom.context({ memoMap })
