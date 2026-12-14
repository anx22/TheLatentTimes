import {
  internalActionGeneric, internalMutationGeneric, internalQueryGeneric,
  type ActionBuilder, type DataModelFromSchemaDefinition, type MutationBuilder, type QueryBuilder,
} from "convex/server";
import type schema from "./schema";

type Model = DataModelFromSchemaDefinition<typeof schema>;
export const internalQuery: QueryBuilder<Model, "internal"> = internalQueryGeneric;
export const internalMutation: MutationBuilder<Model, "internal"> = internalMutationGeneric;
export const internalAction: ActionBuilder<Model, "internal"> = internalActionGeneric;
