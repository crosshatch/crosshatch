import * as Github from "alchemy/GitHub"
import * as Output from "alchemy/Output"
import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import * as String from "effect/String"

export class NotInPrError extends Data.TaggedError("NotInPrError") {}

export const PrComment = (resourceId: string) =>
  Effect.fn("PrComment")(function* <Args extends Array<any>>(template: TemplateStringsArray, ...args: Args) {
    const env = yield* Github.GitHubEnv
    if (env) {
      const { owner, repository, pr } = env
      if (pr) {
        return yield* Github.Comment(resourceId, {
          owner,
          repository,
          issueNumber: pr,
          body: Output.interpolate(template, ...args).pipe(Output.map(String.stripMargin)),
        })
      }
    }
    return
  })

export const PrPreviewComment = Effect.fn(function* <R = never>(preview: {
  readonly name: string
  readonly url: string | undefined | Output.Output<string | undefined, R>
}) {
  const env = yield* Github.GitHubEnv
  if (env) {
    const { sha } = env
    yield* PrComment("PreviewComment")`
    | ### ${preview.name} Preview
    |
    | commit: ${sha}
    |
    | url: ${preview.url}
    `
  }
})
