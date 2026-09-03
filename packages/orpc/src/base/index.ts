import "@orpc/effect/extensions/effect";
import "@orpc/openapi/extensions/route";
import type { WithEffectContext } from "@orpc/effect";
import type { LoggerContext } from "@orpc/pino";
import { os } from "@orpc/server";
import type {
  RequestHeadersPluginContext,
  ResponseHeadersPluginContext,
} from "@orpc/server/plugins";
import type { TodoRepository } from "@workspace/todo";

export interface ORPCContext
  extends
    RequestHeadersPluginContext,
    ResponseHeadersPluginContext,
    LoggerContext,
    WithEffectContext<TodoRepository> {}

export const base = os.$context<ORPCContext>();
