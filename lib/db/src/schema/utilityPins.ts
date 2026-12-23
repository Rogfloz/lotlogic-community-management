import { pgTable, serial, text, integer, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { parksTable } from "./parks";

export const utilityPinsTable = pgTable("utility_pins", {
  id: serial("id").primaryKey(),
  parkId: integer("park_id").notNull().references(() => parksTable.id),
  type: text("type").notNull(),
  label: text("label").notNull(),
  description: text("description"),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUtilityPinSchema = createInsertSchema(utilityPinsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUtilityPin = z.infer<typeof insertUtilityPinSchema>;
export type UtilityPin = typeof utilityPinsTable.$inferSelect;
