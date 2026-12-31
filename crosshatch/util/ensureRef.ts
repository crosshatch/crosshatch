import type * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Ref from "effect/Ref"
import * as S from "effect/Schema"
import * as SchemaIssue from "effect/SchemaIssue"

export const ensureRef = <Identifier, A>(tag: Context.Service<Identifier, Ref.Ref<A>>) =>
  tag.use(Ref.get).pipe(
    Effect.filterOrFail(
      (v): v is NonNullable<A> => !!v,
      () => new S.SchemaError(new SchemaIssue.InvalidValue()),
    ),
  )
