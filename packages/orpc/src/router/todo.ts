import { ORPCError } from "@orpc/server";
import { Effect, Match } from "effect";
import { z } from "zod";
import { base } from "#/base";
import {
  completeTodo,
  createTodo,
  listTodos,
  type TodoError,
  type TodoRepositoryError,
} from "@workspace/todo";

// Match is exhaustive: if a new error tag is added and not handled here,
// TypeScript reports the missing branch.
const toORPCError = (error: TodoError | TodoRepositoryError) =>
  Match.value(error).pipe(
    Match.tag("InvalidTodoId", (e) => new ORPCError("BAD_REQUEST", { message: e.message })),
    Match.tag("InvalidTodoTitle", (e) => new ORPCError("BAD_REQUEST", { message: e.message })),
    Match.tag(
      "TodoNotFound",
      (e) => new ORPCError("NOT_FOUND", { message: `Todo ${e.id} was not found` }),
    ),
    Match.tag(
      "TodoRepositoryError",
      (e) => new ORPCError("INTERNAL_SERVER_ERROR", { message: e.message }),
    ),
    Match.exhaustive,
  );

export const listTodosProcedure = base
  .route({ method: "GET", path: "/todos" })
  .effect(function* () {
    return yield* listTodos().pipe(Effect.mapError(toORPCError));
  });

export const createTodoProcedure = base
  .route({ method: "POST", path: "/todos" })
  .input(z.object({ title: z.string() }))
  .effect(function* ({ input }) {
    return yield* createTodo(input.title).pipe(Effect.mapError(toORPCError));
  });

export const completeTodoProcedure = base
  .route({ method: "POST", path: "/todos/{id}/complete" })
  .input(z.object({ id: z.string() }))
  .effect(function* ({ input }) {
    return yield* completeTodo(input.id).pipe(Effect.mapError(toORPCError));
  });

export const todoRouter = {
  list: listTodosProcedure,
  create: createTodoProcedure,
  complete: completeTodoProcedure,
};
