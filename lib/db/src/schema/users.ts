import { pgTable, serial, text, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { residentsTable } from "./residents";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("resident"),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  residentId: integer("resident_id").references(() => residentsTable.id, { onDelete: "set null" }),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  lastLoginAt: timestamp("last_login_at"),
  resetPasswordToken: text("reset_password_token"),
  resetPasswordExpiresAt: timestamp("reset_password_expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
