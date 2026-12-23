import { pgTable, serial, text, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { parksTable } from "./parks";

export const sitesTable = pgTable("sites", {
  id: serial("id").primaryKey(),
  parkId: integer("park_id").notNull().references(() => parksTable.id),
  siteNumber: text("site_number").notNull(),
  status: text("status").notNull().default("vacant"),
  monthlyRent: numeric("monthly_rent", { precision: 10, scale: 2 }).notNull().default("500"),
  lastInspectionDate: timestamp("last_inspection_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSiteSchema = createInsertSchema(sitesTable).omit({ id: true, createdAt: true });
export type InsertSite = z.infer<typeof insertSiteSchema>;
export type Site = typeof sitesTable.$inferSelect;
