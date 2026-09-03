import { Context, Effect, Option, Schema } from "effect";
import {
  complete,
  parseTodoId,
  parseTodoTitle,
  Todo,
  type TodoId,
  TodoNotFound,
  type TodoTitle,
} from "../domain/todo";

// Errors raised by the persistence adapter. They are part of the port
// contract, so the application layer can reason about them without knowing
// whether the adapter uses Drizzle, another database, or a remote API.
export class TodoRepositoryError extends Schema.TaggedError<TodoRepositoryError>()(
  "TodoRepositoryError",
  {
    message: Schema.String,
    cause: Schema.Unknown,
  },
) {}

// Context.Service declares a dependency (a port) without saying who implements it.
// Every use case below lists TodoRepository in the `R` position of its Effect type.
export class TodoRepository extends Context.Service<
  TodoRepository,
  {
    readonly list: Effect.Effect<ReadonlyArray<Todo>, TodoRepositoryError>;
    readonly findById: (id: TodoId) => Effect.Effect<Option.Option<Todo>, TodoRepositoryError>;
    readonly create: (title: TodoTitle) => Effect.Effect<Todo, TodoRepositoryError>;
    readonly save: (todo: Todo) => Effect.Effect<Todo, TodoRepositoryError>;
  }
>()("example/TodoRepository") {}

// Effect.fn names the use case for traces and stack traces, then returns a
// function that builds an Effect. `yield*` unwraps a nested Effect.
export const createTodo = Effect.fn("createTodo")(function* (rawTitle: string) {
  const title = yield* parseTodoTitle(rawTitle);
  const repository = yield* TodoRepository;

  return yield* repository.create(title);
});

export const completeTodo = Effect.fn("completeTodo")(function* (rawId: string) {
  const id = yield* parseTodoId(rawId);
  const repository = yield* TodoRepository;

  // Option is Effect's alternative to null. Option.match forces us to handle
  // both cases, so a missing todo cannot be forgotten.
  const todo = yield* repository.findById(id).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.fail(new TodoNotFound({ id })),
        onSome: Effect.succeed,
      }),
    ),
  );

  return yield* repository.save(complete(todo));
});

export const listTodos = Effect.fn("listTodos")(function* () {
  const repository = yield* TodoRepository;

  return yield* repository.list;
});
