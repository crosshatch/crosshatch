import * as Context from "effect/Context"
import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import { dual } from "effect/Function"
import type * as S from "effect/Schema"
import * as Stream from "effect/Stream"
import type * as Url from "effect/unstable/http/Url"

import type { Widget, WidgetPayload } from "./Widget.ts"

export interface LauncherConfig {
  readonly url?: string | undefined
}

export class LaunchError extends Data.TaggedError("WidgetError")<{
  readonly cause?: unknown
}> {}

export class Launcher extends Context.Service<
  Launcher,
  {
    readonly launch: <Payload extends WidgetPayload, A extends S.Top, E extends S.Top>(
      widget: Widget<Payload, A, E>,
      payload: Payload["Type"],
    ) => Stream.Stream<A["Type"], Launcher.Error<E>, Payload["EncodingServices"]>
  }
>()("crosshatch/widget/Launcher") {}

export declare namespace Launcher {
  export type Error<E extends S.Top> = LaunchError | Url.UrlError | S.SchemaError | E["Type"]
}

export const launch = dual<
  <Payload extends WidgetPayload>(
    payload: Payload["Type"],
  ) => <A extends S.Top, E extends S.Top>(
    widget: Widget<Payload, A, E>,
  ) => Stream.Stream<A["Type"], Launcher.Error<E>, Payload["EncodingServices"]>,
  <Payload extends WidgetPayload, A extends S.Top, E extends S.Top>(
    widget: Widget<Payload, A, E>,
    payload: Payload["Type"],
  ) => Stream.Stream<A["Type"], Launcher.Error<E>, Payload["EncodingServices"]>
>(
  2,
  <Payload extends WidgetPayload, A extends S.Top, E extends S.Top>(
    widget: Widget<Payload, A, E>,
    payload: Payload["Type"],
  ) =>
    Launcher.pipe(
      Effect.map((launcher) => launcher.launch(widget, payload)),
      Stream.unwrap,
    ),
)
