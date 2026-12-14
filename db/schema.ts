import {sqliteTable,text,integer} from "drizzle-orm/sqlite-core";
export const desk=sqliteTable("desk",{id:text("id").primaryKey(),rev:integer("rev").notNull(),data:text("data").notNull(),updated:text("updated").notNull()});
