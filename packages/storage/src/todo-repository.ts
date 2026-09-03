import { eq } from "drizzle-orm";
import { Effect, Layer, Option, Schema } from "effect";
import {
  Todo,
  type TodoId,
  TodoRepository,
  TodoRepositoryError,
  type TodoTitle,
} from "@workspace/todo";
import { db } from "./client";
import { todoTable } from "./schema/todo";

type TodoRow = typeof todoTable.$inferSelect;

// Decode the database row through the domain schema. If the database contains
// a row the domain would reject, it fails here instead of entering the app as
// an invalid Todo.
const toTodo = (row: TodoRow): Todo =>
  Schema.decodeUnknownSync(Todo)({
    id: row.id,
    title: row.task,
    completed: row.completed,
  });

// Driver failures are not typed by Drizzle, so tryPromise turns them into a
// typed TodoRepositoryError that the application layer can handle.
const query = <A>(run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new TodoRepositoryError({ message: "Todo database query failed", cause }),
  });

// This is the only file that knows Drizzle and the todo table. Replace this
// Layer with another adapter without touching the domain or use cases.
export const TodoRepositoryDrizzle = Layer.succeed(TodoRepository, {
  list: query(async () => {
    const rows = await db.select().from(todoTable).orderBy(todoTable.id);

    return rows.map(toTodo);
  }),

  findById: (id: TodoId) =>
    query(async () => {
      const rows = await db.select().from(todoTable).where(eq(todoTable.id, id)).limit(1);
      const row = rows[0];

      return row ? Option.some(toTodo(row)) : Option.none();
    }),

  create: (title: TodoTitle) =>
    query(async () => {
      const rows = await db.insert(todoTable).values({ task: title }).returning();
      const row = rows[0];

      if (!row) {
        throw new Error("Insert returned no row");
      }

      return toTodo(row);
    }),

  save: (todo: Todo) =>
    query(async () => {
      const rows = await db
        .update(todoTable)
        .set({ task: todo.title, completed: todo.completed })
        .where(eq(todoTable.id, todo.id))
        .returning();
      const row = rows[0];

      if (!row) {
        throw new Error(`Todo ${todo.id} was not found`);
      }

      return toTodo(row);
    }),
});
