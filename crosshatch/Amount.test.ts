import { assert, describe, it } from "@effect/vitest"
import * as BigDecimal from "effect/BigDecimal"
import * as Effect from "effect/Effect"
import { pipe } from "effect/Function"
import * as S from "effect/Schema"

import * as Amount from "./Amount.ts"

const assertAmount = (actual: Amount.Amount, expected: string) =>
  assert.isTrue(
    BigDecimal.equals(actual, BigDecimal.fromStringUnsafe(expected)),
    `expected ${BigDecimal.format(actual)} to equal ${expected}`,
  )

const parseCases = [
  { input: "10", expected: "10" },
  { input: "1.5", expected: "1.5" },
  { input: " 1.5 ", expected: "1.5" },
  { input: ".5", expected: "0.5" },
  { input: "1.", expected: "1" },
  { input: "0.000001", expected: "0.000001" },
  { input: "0", expected: "0" },
  { input: "+1", expected: "1" },
] as const

const invalidCases = [
  { input: "", reason: /non-empty amount string/u },
  { input: "   ", reason: /non-empty amount string/u },
  { input: "not-a-number", reason: /parsed into a BigDecimal/u },
  { input: "$1", reason: /parsed into a BigDecimal/u },
  { input: "-1", reason: /greater than or equal to 0/u },
  { input: -1, reason: /greater than or equal to 0/u },
  { input: -1n, reason: /greater than or equal to 0/u },
  { input: NaN, reason: /finite number/u },
  { input: Infinity, reason: /finite number/u },
] as const

const decodeAtomic = S.decodeEffect(Amount.Atomic)
const decodeFromString = S.decodeEffect(Amount.AmountFromString)
const encodeFromString = S.encodeEffect(Amount.AmountFromString)

const toAtomicCases = [
  { amount: 1, decimals: 6, expected: "1000000" },
  { amount: 1, decimals: 18, expected: `1${"0".repeat(18)}` },
  { amount: 0, decimals: 6, expected: "0" },
  { amount: "1e5", decimals: 6, expected: "100000000000" },
  { amount: 1, decimals: 0, expected: "1" },
  { amount: "1.1", decimals: 0, expected: "2" },
  { amount: "1.1", decimals: 0, rounding: "floor", expected: "1" },
  { amount: "0.0000001", decimals: 6, expected: "1" },
  { amount: "0.0000001", decimals: 6, rounding: "floor", expected: "0" },
  { amount: "1.0000001", decimals: 6, expected: "1000001" },
  { amount: "1.000001", decimals: 6, expected: "1000001" },
  { amount: "0.9999991", decimals: 6, expected: "1000000" },
  { amount: "1.0000005", decimals: 6, rounding: "half-even", expected: "1000000" },
] as const

const displayCases = [
  { amount: 20, decimals: 2, expected: "20.00" },
  { amount: "1.5", decimals: 2, expected: "1.50" },
  { amount: "1.239", decimals: 2, expected: "1.23" },
  { amount: "1.9", decimals: 0, expected: "1" },
  { amount: 0, decimals: 2, expected: "0.00" },
  { amount: "0.001", decimals: 2, expected: "0.00" },
] as const

describe(import.meta.url, () => {
  it.effect.each(parseCases)(
    "parses $input as $expected",
    Effect.fn(function* (parseCase) {
      assertAmount(yield* Amount.from(parseCase.input), parseCase.expected)
    }),
  )

  it.effect.each(invalidCases)(
    "rejects invalid input $input",
    Effect.fn(function* (invalidCase) {
      assert.match((yield* Effect.flip(Amount.from(invalidCase.input))).message, invalidCase.reason)
    }),
  )

  it.effect(
    "reports the rejected input",
    Effect.fn(function* () {
      assert.strictEqual((yield* Effect.flip(Amount.from(""))).issue.input, "")
    }),
  )

  it.effect(
    "supports arbitrary-size amounts",
    Effect.fn(function* () {
      assertAmount(yield* Amount.from("1e65"), `1${"0".repeat(65)}`)
      assertAmount(yield* Amount.from(10n ** 200n), `1${"0".repeat(200)}`)
      assert.strictEqual(yield* decodeAtomic(`1${"0".repeat(200)}`), `1${"0".repeat(200)}`)
      assertAmount(yield* BigDecimal.make(10n ** 200n, 0).pipe(S.decodeEffect(Amount.Amount)), `1${"0".repeat(200)}`)
    }),
  )

  it.effect(
    "rejects invalid BigDecimal scales",
    Effect.fn(function* () {
      const withScale = (scale: number) => Object.assign(BigDecimal.make(15n, 0), { scale })
      assert.match((yield* Amount.from(withScale(1.5)).pipe(Effect.flip)).message, /safe integer scale/u)
      assert.match((yield* Amount.from(withScale(NaN)).pipe(Effect.flip)).message, /safe integer scale/u)
      assert.match(
        (yield* Effect.flip(withScale(Number.MAX_SAFE_INTEGER + 1).pipe(S.decodeEffect(Amount.Amount)))).message,
        /safe integer scale/u,
      )
    }),
  )

  it.effect(
    "validates atomic strings",
    Effect.fn(function* () {
      assert.strictEqual(yield* decodeAtomic("0"), "0")
      assert.strictEqual(yield* decodeAtomic("1234567890"), "1234567890")
      for (const input of ["", "01", "-1", "+1", "1.0", "1e6", " 1", "abc"] as const) {
        assert.isTrue(S.isSchemaError(yield* pipe(input, decodeAtomic, Effect.flip)))
      }
    }),
  )

  it.effect(
    "converts large atomic values without assuming an asset limit",
    Effect.fn(function* () {
      const atomic = yield* Amount.toAtomic(yield* Amount.from(10n ** 200n), { decimals: 18 })
      assert.strictEqual(atomic, `1${"0".repeat(218)}`)
      assert.strictEqual(yield* decodeAtomic(atomic), atomic)
    }),
  )

  it.effect(
    "constructs from numbers, bigints, and decimals",
    Effect.fn(function* () {
      assertAmount(yield* Amount.from(0.01), "0.01")
      assertAmount(yield* Amount.from(10n), "10")
      assertAmount(yield* Amount.from(BigDecimal.fromStringUnsafe("2.5")), "2.5")
    }),
  )

  it.effect.each(toAtomicCases)(
    "converts $amount to $expected atomic units with $decimals decimals",
    Effect.fn(function* ({ amount, decimals, expected, ...options }) {
      assert.strictEqual<string>(yield* Amount.toAtomic(yield* Amount.from(amount), { decimals, ...options }), expected)
    }),
  )

  it.effect(
    "validates decimal precision across public APIs",
    Effect.fn(function* () {
      const amount = yield* Amount.from(1)
      const atomic = Amount.Atomic.make("1")
      for (const decimals of [-1, 1.5, NaN, Infinity, Amount.MAX_DECIMALS + 1, Number.MAX_SAFE_INTEGER]) {
        assert.isTrue(S.isSchemaError(yield* Effect.flip(Amount.toAtomic(amount, { decimals }))))
        assert.isTrue(S.isSchemaError(yield* Effect.flip(Amount.fromAtomic(atomic, { decimals }))))
        assert.isTrue(S.isSchemaError(yield* Effect.flip(Amount.display(amount, decimals))))
        assert.isTrue(S.isSchemaError(yield* pipe(atomic, S.decodeEffect(Amount.atomic({ decimals })), Effect.flip)))
        assert.isTrue(S.isSchemaError(yield* Effect.flip(amount.pipe(S.encodeEffect(Amount.atomic({ decimals }))))))
      }
    }),
  )

  it.effect(
    "accepts decimals from 0 through MAX_DECIMALS",
    Effect.fn(function* () {
      const amount = yield* Amount.from(1)
      const atomic = Amount.Atomic.make("1")

      assert.strictEqual(yield* Amount.toAtomic(amount, { decimals: 0 }), "1")
      assertAmount(yield* Amount.fromAtomic(atomic, { decimals: 0 }), "1")
      assert.strictEqual(yield* Amount.display(amount, 0), "1")
      assertAmount(yield* pipe(atomic, S.decodeEffect(Amount.atomic({ decimals: 0 }))), "1")
      assert.strictEqual(yield* amount.pipe(S.encodeEffect(Amount.atomic({ decimals: 0 }))), "1")
      assert.strictEqual(
        yield* Amount.toAtomic(yield* Amount.fromAtomic(Amount.Atomic.make("0"), { decimals: 0 }), { decimals: 0 }),
        "0",
      )

      const max = Amount.MAX_DECIMALS
      assert.strictEqual(yield* Amount.toAtomic(amount, { decimals: max }), `1${"0".repeat(max)}`)
      assertAmount(yield* Amount.fromAtomic(atomic, { decimals: max }), `0.${"0".repeat(max - 1)}1`)
      assert.strictEqual(yield* Amount.display(amount, max), `1.${"0".repeat(max)}`)
      assertAmount(yield* pipe(atomic, S.decodeEffect(Amount.atomic({ decimals: max }))), `0.${"0".repeat(max - 1)}1`)
      assert.strictEqual(yield* amount.pipe(S.encodeEffect(Amount.atomic({ decimals: max }))), `1${"0".repeat(max)}`)
      assert.strictEqual(
        yield* Amount.toAtomic(yield* Amount.fromAtomic(atomic, { decimals: max }), { decimals: max }),
        "1",
      )
    }),
  )

  it.effect(
    "converts atomic units to nominal amounts losslessly",
    Effect.fn(function* () {
      assertAmount(yield* Amount.fromAtomic(Amount.Atomic.make("1000000"), { decimals: 6 }), "1")
      assertAmount(yield* Amount.fromAtomic(Amount.Atomic.make("0"), { decimals: 6 }), "0")
      assertAmount(yield* Amount.fromAtomic(Amount.Atomic.make("1"), { decimals: 18 }), "0.000000000000000001")
      const original = Amount.Atomic.make(`1${"0".repeat(200)}1`)
      const nominal = yield* Amount.fromAtomic(original, { decimals: 18 })
      assert.strictEqual(yield* Amount.toAtomic(nominal, { decimals: 18 }), original)
    }),
  )

  describe("codecs", () => {
    it.effect(
      "round-trips through the atomic schema codec",
      Effect.fn(function* () {
        const codec = Amount.atomic({ decimals: 6 })
        const decode = S.decodeEffect(codec)
        const encode = S.encodeEffect(codec)
        const decoded = yield* decode(Amount.Atomic.make("1500000"))
        assertAmount(decoded, "1.5")
        assert.strictEqual(yield* encode(decoded), "1500000")
        assert.isTrue(S.isSchemaError(yield* pipe("01", decode, Effect.flip)))
        const overPrecise = yield* Amount.from("1.0000001")
        const encoded = yield* encode(overPrecise)
        assert.strictEqual(encoded, "1000001")
        assertAmount(yield* decode(encoded), "1.000001")
      }),
    )

    it.effect(
      "round-trips through the string schema codec",
      Effect.fn(function* () {
        const decoded = yield* decodeFromString("1.50")
        assertAmount(decoded, "1.5")
        assert.strictEqual(yield* encodeFromString(decoded), "1.5")
        assert.isTrue(S.isSchemaError(yield* pipe("-1", decodeFromString, Effect.flip)))
        assertAmount(yield* decodeFromString("1".repeat(200)), "1".repeat(200))
        const exponent = yield* decodeFromString("1e5")
        assertAmount(exponent, "100000")
        assert.strictEqual(yield* encodeFromString(exponent), "100000")
        const fraction = yield* decodeFromString("1e-5")
        assertAmount(fraction, "0.00001")
        assert.strictEqual(yield* encodeFromString(fraction), "0.00001")
        const dust = yield* decodeFromString("1e-18")
        assertAmount(dust, "0.000000000000000001")
        assert.strictEqual(yield* encodeFromString(dust), "0.000000000000000001")
      }),
    )
  })

  describe("formatting", () => {
    it.effect(
      "formats nominal amounts",
      Effect.fn(function* () {
        assert.strictEqual(Amount.format(yield* Amount.from(10)), "10")
        assert.strictEqual(Amount.format(yield* Amount.from("1.50")), "1.5")
        assert.strictEqual(Amount.format(yield* Amount.from("0.000001")), "0.000001")
        assert.strictEqual(
          Amount.format(yield* Amount.fromAtomic(Amount.Atomic.make("1"), { decimals: 18 })),
          "0.000000000000000001",
        )
        assert.strictEqual(Amount.format(yield* Amount.from(10n ** 200n)), `1${"0".repeat(200)}`)
      }),
    )

    it.effect.each(displayCases)(
      "displays $amount as $expected with $decimals decimals",
      Effect.fn(function* (displayCase) {
        assert.strictEqual(
          yield* Amount.display(yield* Amount.from(displayCase.amount), displayCase.decimals),
          displayCase.expected,
        )
      }),
    )
  })
})
