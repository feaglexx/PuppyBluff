import { integer, sqliteTable, text, index } from "drizzle-orm/sqlite-core";
export const rooms=sqliteTable("puppy_rooms", {
  id: text("id").primaryKey(),
  state: text("state").notNull(),
  revision: integer("revision").notNull(),
  expires: integer("expires").notNull()
}, t=>[index("puppy_rooms_expiry").on(t.expires)]);

