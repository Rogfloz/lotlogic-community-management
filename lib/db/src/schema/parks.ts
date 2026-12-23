import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const parksTable = pgTable("parks", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull().default(""),
  totalSites: integer("total_sites").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertParkSchema = createInsertSchema(parksTable).omit({ id: true, createdAt: true });
export type InsertPark = z.infer<typeof insertParkSchema>;
export type Park = typeof parksTable.$inferSelect;
