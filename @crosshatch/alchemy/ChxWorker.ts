import type { WorkerDomainConfig, WorkerProps } from "alchemy/Cloudflare"
import { Stack } from "alchemy/Stack"
import * as Effect from "effect/Effect"
import * as Match from "effect/Match"
import * as String from "effect/String"

export const make = Effect.fnUntraced(function* ({
  domain: domain_,
  assets,
  port,
  main,
}: {
  readonly main?: string | undefined
  readonly domain: string
  readonly assets?: string | undefined
  readonly port: number
}) {
  return {
    ...(yield* domain(domain_)),
    ...(main ? { main } : {}),
    ...(assets
      ? {
          assets: {
            directory: "dist",
            htmlHandling: "drop-trailing-slash",
            notFoundHandling: "single-page-application",
          },
          rootDir: assets,
        }
      : {}),
    compatibility: {
      date: "2026-02-05",
      flags: ["global_fetch_strictly_public", "nodejs_compat"],
    },
    dev: {
      host: "127.0.0.1",
      port,
      strictPort: true,
    },
    observability: { enabled: true },
    placement: { mode: "smart" },
  } satisfies WorkerProps
})

const domain = (domain: string) =>
  Stack.pipe(
    Effect.map((stack) =>
      Match.value(stack.stage).pipe(
        Match.when("prod", () => withAlias(domain)),
        Match.when(String.startsWith("staging-"), (stage) => withAlias(`${stage}.${domain}`)),
        Match.orElse(() => ({})),
      ),
    ),
  )

const withAlias = (name: string) => ({
  domain: {
    aliases: [`www.${name}`],
    name,
  } satisfies WorkerDomainConfig,
})
