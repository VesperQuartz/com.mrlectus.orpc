import { ManagedRuntime } from "effect";
import { TodoRepositoryDrizzle } from "@workspace/storage/todo-repository";

export const todoRuntime = ManagedRuntime.make(TodoRepositoryDrizzle);
