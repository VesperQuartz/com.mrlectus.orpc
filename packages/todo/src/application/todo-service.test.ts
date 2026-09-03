import { Effect, Layer, Option, Ref, Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { Todo, TodoId, type TodoTitle } from "../domain/todo";
import { completeTodo, createTodo, TodoRepository } from "./todo-service";

const TodoRepositoryTest = Layer.effect(
  TodoRepository,
  Effect.gen(function* () {
    // Ref is Effect's mutable cell, safe to share between fibers. Here it
    // stands in for the database table and its identity sequence.
    const store = yield* Ref.make(new Map<TodoId, Todo>());
    const nextId = yield* Ref.make(0);

    return {
      list: Ref.get(store).pipe(Effect.map((todos) => [...todos.values()])),
      findById: (id: TodoId) =>
        Ref.get(store).pipe(Effect.map((todos) => Option.fromNullishOr(todos.get(id)))),
      create: (title: TodoTitle) =>
        Effect.gen(function* () {
          const id = yield* Ref.updateAndGet(nextId, (value) => value + 1);
          const todo = new Todo({ id: Schema.decodeSync(TodoId)(id), title, completed: false });

          yield* Ref.update(store, (todos) => new Map(todos).set(todo.id, todo));

          return todo;
        }),
      save: (todo: Todo) =>
        Ref.update(store, (todos) => new Map(todos).set(todo.id, todo)).pipe(Effect.as(todo)),
    };
  }),
);

describe("todo service", () => {
  it("creates and completes a todo", async () => {
    const program = Effect.gen(function* () {
      const created = yield* createTodo("write the example");
      return yield* completeTodo(String(created.id));
    });

    const completed = await Effect.runPromise(Effect.provide(program, TodoRepositoryTest));

    expect(completed.completed).toBe(true);
  });

  it("rejects a blank title", async () => {
    const error = await Effect.runPromise(
      Effect.flip(Effect.provide(createTodo("   "), TodoRepositoryTest)),
    );

    expect(error._tag).toBe("InvalidTodoTitle");
  });

  it("reports a missing todo", async () => {
    const error = await Effect.runPromise(
      Effect.flip(Effect.provide(completeTodo("999"), TodoRepositoryTest)),
    );

    expect(error._tag).toBe("TodoNotFound");
  });
});
