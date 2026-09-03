import { Effect, Schema } from "effect";

// A branded primitive is still a number at runtime, but its type is distinct:
// a plain number cannot be passed where a TodoId is expected.
export const TodoId = Schema.Int.check(Schema.isGreaterThan(0)).pipe(Schema.brand("TodoId"));
export type TodoId = typeof TodoId.Type;

// Decoding trims the title, so "  write docs  " becomes "write docs".
// The pattern check rejects titles that contain only whitespace.
export const TodoTitle = Schema.String.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(120),
  Schema.isPattern(/\S/),
).pipe(Schema.brand("TodoTitle"));
export type TodoTitle = typeof TodoTitle.Type;

// Schema.Class gives the entity runtime validation and a nominal type.
export class Todo extends Schema.Class<Todo>("example/Todo")({
  id: TodoId,
  title: TodoTitle,
  completed: Schema.Boolean,
}) {}

// Schema.TaggedError gives every error a `_tag`, which is what Match uses
// to select the right branch exhaustively.
export class InvalidTodoId extends Schema.TaggedError<InvalidTodoId>()("InvalidTodoId", {
  message: Schema.String,
}) {}

export class InvalidTodoTitle extends Schema.TaggedError<InvalidTodoTitle>()("InvalidTodoTitle", {
  message: Schema.String,
}) {}

export class TodoNotFound extends Schema.TaggedError<TodoNotFound>()("TodoNotFound", {
  id: TodoId,
}) {}

export type TodoError = InvalidTodoId | InvalidTodoTitle | TodoNotFound;

export const parseTodoId = (raw: string) =>
  Schema.decodeUnknownEffect(TodoId)(Number(raw)).pipe(
    Effect.mapError(() => new InvalidTodoId({ message: `"${raw}" is not a valid todo id` })),
  );

export const parseTodoTitle = (raw: string) =>
  Schema.decodeUnknownEffect(TodoTitle)(raw.trim()).pipe(
    Effect.mapError(
      () =>
        new InvalidTodoTitle({
          message: "Todo title must be 1-120 characters and contain visible text",
        }),
    ),
  );

export const complete = (todo: Todo): Todo =>
  new Todo({ id: todo.id, title: todo.title, completed: true });
