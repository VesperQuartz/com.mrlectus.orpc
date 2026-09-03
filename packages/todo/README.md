# Todo example (DDD + Effect)

A small reference for layering one feature without leaking transport or database details into the domain.

## Layers

- `packages/todo/src/domain/todo.ts` — `TodoId` and `TodoTitle` value objects, the `Todo` entity, and domain errors. No oRPC, database, or Layer imports.
- `packages/todo/src/application/todo-service.ts` — use cases (`createTodo`, `completeTodo`, `listTodos`) and the `TodoRepository` port declared with `Context.Service`. Every use case returns `Effect<Success, Error, TodoRepository>`.
- `packages/storage/src/todo-repository.ts` — Drizzle adapter built as a `Layer`. It is the only file that knows the database table.
- `packages/orpc/src/router/todo.ts` — oRPC procedures. Zod validates transport input, and domain/repository errors are mapped to `ORPCError` with `Match`.
- `apps/server/src/runtime.ts` — `ManagedRuntime` built from the adapter layer. The server passes its context to oRPC under `"effect/context"`.

## Flow

```text
packages/orpc  router/todo.ts
        |
        v
packages/todo  application/todo-service.ts -> domain/todo.ts
                              |
                              v
                       TodoRepository (port)
                              ^
                              |
packages/storage  TodoRepositoryDrizzle (Layer)
                              ^
                              |
apps/server       todoRuntime
```

## Concepts used here

- **`Effect<A, E, R>`** describes a computation that succeeds with `A`, fails with `E`, and needs the services `R`. Nothing runs until the effect is executed by a runtime or `Effect.runPromise`.
- **`Schema`** validates data and gives it a TypeScript type. `Schema.Class` defines the `Todo` entity, `Schema.brand` makes `TodoId` and `TodoTitle` distinct from plain numbers/strings, and `Schema.TaggedError` gives every error a `_tag`.
- **`Context.Service`** declares a dependency (the `TodoRepository` port) without choosing an implementation. The `R` type of a use case tells you which services it needs.
- **`Layer`** is a recipe for building a service. `TodoRepositoryDrizzle` builds the port from the Drizzle client; the domain and use cases never see that layer.
- **`ManagedRuntime`** builds the layer once at startup and keeps its services alive. The server passes the resulting context to every request.
- **`Effect.fn`** names a use case for traces and stack traces, then returns a function that creates an Effect. `yield*` unwraps a nested Effect.
- **`Option`** is the typed alternative to `null`. `Option.match` forces both the present and missing cases to be handled.
- **`Match`** is exhaustive pattern matching over `_tag`. Adding a new error without handling it becomes a TypeScript error.
- **`Ref`** is Effect's mutable cell, safe to share between fibers. The production adapter does not need it; it appears only in the test fake, where it stands in for the database table and its identity sequence.

## Database

The table lives in `packages/storage/src/schema/todo.ts`. The existing column is named `task`; the adapter maps it to the domain's `title`.

Apply schema changes with:

```bash
bun run --filter @workspace/storage db:push
```

The API needs `DATABASE_URL` at startup because the Drizzle client is created when `@workspace/storage` is imported.
