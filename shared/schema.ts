import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, real, uuid, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const userRoleEnum = pgEnum('user_role', ['admin', 'normal', 'store_owner']);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 60 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  address: text("address"),
  password: text("password").notNull(),
  role: userRoleEnum("role").notNull().default('normal'),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const stores = pgTable("stores", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  address: text("address").notNull(),
  ownerId: uuid("owner_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const ratings = pgTable("ratings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  storeId: uuid("store_id").references(() => stores.id).notNull(),
  rating: integer("rating").notNull(), // 1-5
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  ratings: many(ratings),
  ownedStores: many(stores),
}));

export const storesRelations = relations(stores, ({ many, one }) => ({
  ratings: many(ratings),
  owner: one(users, { fields: [stores.ownerId], references: [users.id] }),
}));

export const ratingsRelations = relations(ratings, ({ one }) => ({
  user: one(users, { fields: [ratings.userId], references: [users.id] }),
  store: one(stores, { fields: [ratings.storeId], references: [stores.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users, {
  name: z.string().min(20, "Name must be at least 20 characters").max(60, "Name cannot exceed 60 characters"),
  email: z.string().email("Please enter a valid email address"),
  address: z.string().max(400, "Address cannot exceed 400 characters").optional(),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(16, "Password cannot exceed 16 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[^a-zA-Z0-9]/, "Password must contain at least one special character"),
  role: z.enum(['admin', 'normal', 'store_owner']).optional(),
}).omit({ id: true, createdAt: true });

export const insertStoreSchema = createInsertSchema(stores, {
  name: z.string().min(1, "Store name is required").max(255, "Store name too long"),
  email: z.string().email("Please enter a valid email address"),
  address: z.string().min(1, "Address is required").max(400, "Address cannot exceed 400 characters"),
}).omit({ id: true, createdAt: true });

export const insertRatingSchema = createInsertSchema(ratings, {
  rating: z.number().int().min(1, "Rating must be at least 1").max(5, "Rating cannot exceed 5"),
}).omit({ id: true, createdAt: true, updatedAt: true });

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(16, "Password cannot exceed 16 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[^a-zA-Z0-9]/, "Password must contain at least one special character"),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertStore = z.infer<typeof insertStoreSchema>;
export type Store = typeof stores.$inferSelect;
export type InsertRating = z.infer<typeof insertRatingSchema>;
export type Rating = typeof ratings.$inferSelect;
export type LoginCredentials = z.infer<typeof loginSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;

// Extended types for frontend
export type UserWithStats = User & {
  totalRatings?: number;
  averageRating?: number;
};

export type StoreWithStats = Store & {
  averageRating?: number;
  totalRatings?: number;
  myRating?: number;
  ownerName?: string;
};

export type RatingWithUser = Rating & {
  user: {
    name: string;
    email: string;
  };
};
