import { Entry } from "@napi-rs/keyring"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as Redacted from "effect/Redacted"

import { Keychain } from "../index.ts"

const f = <A>({
  name,
  operation,
  evaluate,
}: {
  readonly name: string
  readonly operation: Keychain.KeychainOperation
  readonly evaluate: (entry: Entry) => A
}) =>
  Effect.try({
    try: () => evaluate(new Entry("crosshatch", name)),
    catch: (cause) => new Keychain.KeychainError({ name, operation, cause }),
  })

export const layer = Layer.succeed(Keychain.Keychain, {
  get: (name: string) =>
    f({ name, operation: "read", evaluate: (entry) => entry.getSecret() }).pipe(
      Effect.map((secret) => (secret ? Redacted.make(new Uint8Array(secret)) : undefined)),
    ),

  set: (name: string, secret: Redacted.Redacted<Uint8Array>) =>
    f({ name, operation: "write", evaluate: (entry) => entry.setSecret(Redacted.value(secret)) }),

  remove: (name: string) => f({ name, operation: "remove", evaluate: (entry) => entry.deleteCredential() }),
})
