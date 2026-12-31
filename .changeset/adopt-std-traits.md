---
"crosshatch": patch
"@crosshatch/alchemy": patch
---

Refactor to the conventions in `crosshatch/std.traits`. Breaking changes:

- `ChxRpc`: `crosshatch_SendPayment` fails with a typed `SendPaymentError`
  instead of `S.Never`, and its payload no longer has a `traceId` field.
  `Bridge.propose` fails with `ProposeError` instead of dying.
- `Keychain`: `set` takes and `get` returns a `Redacted` secret.
- `Payload.payload` and `Requirements.extra` are `S.JsonObject`, so non-JSON
  values are rejected on decode.
- `Ed25519PublicKey.verify`, `Hmac.digest` and `SocketSignature.makeSocket` take
  one params object.
- `Cek.fromPrf` no longer takes a config and is always non-extractable.
- Renames: `Accept.Accepted` to `Acceptance`, `Payload.Acceptable` to
  `AcceptablePayload`, `Invoices.layerMemory` to `Invoices.layer`, and
  `ChxWorker.config` to `ChxWorker.make` in `@crosshatch/alchemy`.
- The `crosshatch/util/string` subpath is now `crosshatch/util/stringRaw`.
