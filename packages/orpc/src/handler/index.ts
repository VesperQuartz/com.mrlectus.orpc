import { OpenAPIHandler } from "@orpc/openapi/fetch";
import type { Context as EffectContext } from "effect";
import type { TodoRepository } from "@workspace/todo";
import { API_PREFIX } from "#/config";
import { serverPlugins } from "#/plugins/server";
import { router } from "#/router";

export const handler = new OpenAPIHandler(router, {
  plugins: serverPlugins,
});

// The composition root builds the Effect runtime and passes its context here.
// Keeping the factory in the server app keeps @workspace/orpc free of database
// imports.
export const createFetch =
  (getEffectContext: () => Promise<EffectContext.Context<TodoRepository>>) =>
  async (request: Request): Promise<Response> => {
    const { matched, response } = await handler.handle(request, {
      prefix: API_PREFIX,
      context: {
        "effect/context": await getEffectContext(),
      },
    });

    if (matched) {
      return response;
    }

    return new Response("Not Found", { status: 404 });
  };
