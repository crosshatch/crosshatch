import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as Layer from "effect/Layer"
import * as Redacted from "effect/Redacted"
import { Address, Hash, type Hex, Mnemonic as OxMnemonic, Secp256k1, Signature, TypedData } from "ox"

import * as Mnemonic from "../Mnemonic.ts"

export type SignTypedData = <
  const typedData extends TypedData.TypedData | Record<string, unknown>,
  primaryType extends keyof typedData | "EIP712Domain",
>(
  value: TypedData.Definition<typedData, primaryType>,
) => Hex.Hex

export class Eip155Signer extends Context.Service<
  Eip155Signer,
  {
    readonly address: Address.Address
    readonly signTypedData: SignTypedData
  }
>()("crosshatch/Eip155/Eip155Signer") {}

export const layerFromMnemonic = Layer.effect(
  Eip155Signer,
  Effect.gen(function* () {
    const mnemonic = yield* Mnemonic.Mnemonic
    const privateKey = OxMnemonic.toPrivateKey(Redacted.value(mnemonic), { as: "Hex" })
    const publicKey = Secp256k1.getPublicKey({ privateKey })
    const signTypedData: SignTypedData = (typedData) =>
      pipe(
        typedData,
        TypedData.encode,
        Hash.keccak256,
        (payload) => Secp256k1.sign({ extraEntropy: false, payload, privateKey }),
        Signature.toHex,
      )
    return {
      address: Address.fromPublicKey(publicKey, { checksum: true }),
      signTypedData,
    }
  }),
)
