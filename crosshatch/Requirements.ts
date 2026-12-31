import * as Array from "effect/Array"
import * as Duration from "effect/Duration"
import * as Effect from "effect/Effect"
import { flow } from "effect/Function"
import * as Record from "effect/Record"
import * as S from "effect/Schema"
import type { UnionToIntersection } from "effect/Types"
import * as UndefinedOr from "effect/UndefinedOr"

import { Address } from "./Address.ts"
import * as Amount from "./Amount.ts"
import { Asset, type Denomination, type LogicalAsset } from "./Asset.ts"
import { ChainId } from "./ChainId.ts"

export type Requirements = typeof Requirements.Type
export const Requirements = S.Struct({
  amount: Amount.Atomic,
  asset: Asset,
  extra: S.JsonObject.pipe(S.optional),
  maxTimeoutSeconds: S.Int.check(S.isGreaterThan(0)),
  network: ChainId,
  payTo: Address,
  scheme: S.Literals(["exact", "upto"]),
})

export type RequirementsLike =
  | Requirements
  | Effect.Effect<Requirements, S.SchemaError>
  | Array<Requirements>
  | Effect.Effect<Array<Requirements>, S.SchemaError>

export const logical = Effect.fnUntraced(function* <A extends LogicalAsset>(
  asset: A,
  config: {
    readonly amount: Amount.Input
    readonly recipients: {
      readonly [K in keyof A]?: { readonly [K2 in keyof A[K]]?: typeof Address.Type | undefined } | undefined
    }
    readonly ttl?: Duration.Input | undefined
  },
) {
  const maxTimeoutSeconds = UndefinedOr.match(config.ttl, {
    onDefined: flow(Duration.fromInputUnsafe, Duration.toSeconds, Math.ceil),
    onUndefined: () => 300,
  })
  const nominal = yield* Amount.from(config.amount)
  const payees = Record.toEntries(config.recipients).flatMap(([namespace, references]) =>
    references
      ? Record.toEntries(references).flatMap(([reference, payTo]) => {
          const physical = asset[namespace]?.[reference]
          return physical && payTo
            ? [{ network: ChainId.make(`${namespace}:${reference}`, { disableChecks: true }), physical, payTo }]
            : []
        })
      : [],
  )
  return yield* Effect.forEach(payees, (payee) =>
    Amount.toAtomic(nominal, payee.physical).pipe(
      Effect.map((amount): Requirements => ({
        amount,
        asset: Asset.make(payee.physical.asset, { disableChecks: true }),
        maxTimeoutSeconds,
        network: payee.network,
        payTo: payee.payTo,
        scheme: "exact",
        extra: { name: payee.physical.name, version: payee.physical.version },
      })),
    ),
  )
})

export const denomination = <A extends Denomination>(
  denomination: A,
  config: {
    readonly amount: Amount.Input
    readonly recipients: UnionToIntersection<
      {
        readonly [K in keyof A]: {
          readonly [K2 in keyof A[K]]?:
            | { readonly [K3 in keyof A[K][K2]]?: typeof Address.Type | undefined }
            | undefined
        }
      }[keyof A]
    >
    readonly ttl?: Duration.Input | undefined
  },
) =>
  Effect.forEach(Record.toEntries(denomination), ([_k, logicalAsset]) => logical(logicalAsset, config as never), {
    concurrency: "unbounded",
  }).pipe(Effect.map(Array.flatten))
