import { users, stores, ratings, type User, type InsertUser, type Store, type InsertStore, type Rating, type InsertRating, type UserWithStats, type StoreWithStats, type RatingWithUser } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, avg, count, ilike, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserPassword(id: string, hashedPassword: string): Promise<void>;
  getUsers(filters?: { name?: string; email?: string; address?: string; role?: string }, sorting?: { sortBy?: string; sortOrder?: 'asc' | 'desc' }): Promise<UserWithStats[]>;
  deleteUser(id: string): Promise<void>;

  // Store methods
  getStore(id: string): Promise<Store | undefined>;
  getStoreByEmail(email: string): Promise<Store | undefined>;
  getStoreByOwnerId(ownerId: string): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  getStores(search?: { name?: string; address?: string }, sorting?: { sortBy?: string; sortOrder?: 'asc' | 'desc' }): Promise<StoreWithStats[]>;
  deleteStore(id: string): Promise<void>;

  // Rating methods
  getRating(userId: string, storeId: string): Promise<Rating | undefined>;
  createRating(rating: InsertRating): Promise<Rating>;
  updateRating(userId: string, storeId: string, ratingValue: number): Promise<Rating>;
  getStoreRatings(storeId: string): Promise<RatingWithUser[]>;
  
  // Statistics
  getSystemStats(): Promise<{ totalUsers: number; totalStores: number; totalRatings: number }>;
  getStoreStats(storeId: string): Promise<{ averageRating: number; totalRatings: number; fiveStarRatings: number; monthlyRatings: number }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserPassword(id: string, hashedPassword: string): Promise<void> {
    await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, id));
  }

  async getUsers(filters?: { name?: string; email?: string; address?: string; role?: string }, sorting?: { sortBy?: string; sortOrder?: 'asc' | 'desc' }): Promise<UserWithStats[]> {
    let queryBuilder = db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        address: users.address,
        role: users.role,
        password: users.password,
        createdAt: users.createdAt,
        totalRatings: count(ratings.id),
        averageRating: avg(ratings.rating),
      })
      .from(users)
      .leftJoin(ratings, eq(users.id, ratings.userId))
      .groupBy(users.id);

    if (filters) {
      const conditions = [];
      if (filters.name) conditions.push(ilike(users.name, `%${filters.name}%`));
      if (filters.email) conditions.push(ilike(users.email, `%${filters.email}%`));
      if (filters.address) conditions.push(ilike(users.address, `%${filters.address}%`));
      if (filters.role) conditions.push(eq(users.role, filters.role as any));
      
      if (conditions.length > 0) {
        queryBuilder = queryBuilder.where(and(...conditions));
      }
    }

    // Add sorting
    if (sorting?.sortBy && sorting?.sortOrder) {
      const column = sorting.sortBy === 'name' ? users.name :
                    sorting.sortBy === 'email' ? users.email :
                    sorting.sortBy === 'role' ? users.role :
                    users.name; // default to name
      
      queryBuilder = sorting.sortOrder === 'asc' ? 
        queryBuilder.orderBy(asc(column)) : 
        queryBuilder.orderBy(desc(column));
    }

    const result = await queryBuilder;
    return result.map(row => ({
      ...row,
      totalRatings: Number(row.totalRatings) || 0,
      averageRating: row.averageRating ? Number(row.averageRating) : undefined,
    }));
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getStore(id: string): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.id, id));
    return store || undefined;
  }

  async getStoreByEmail(email: string): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.email, email));
    return store || undefined;
  }

  async getStoreByOwnerId(ownerId: string): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.ownerId, ownerId));
    return store || undefined;
  }

  async createStore(insertStore: InsertStore): Promise<Store> {
    const [store] = await db
      .insert(stores)
      .values(insertStore)
      .returning();
    return store;
  }

  async getStores(search?: { name?: string; address?: string }, sorting?: { sortBy?: string; sortOrder?: 'asc' | 'desc' }): Promise<StoreWithStats[]> {
    const owner = alias(users, 'owner');
    
    let queryBuilder = db
      .select({
        id: stores.id,
        name: stores.name,
        email: stores.email,
        address: stores.address,
        ownerId: stores.ownerId,
        createdAt: stores.createdAt,
        averageRating: avg(ratings.rating),
        totalRatings: count(ratings.id),
        ownerName: owner.name,
      })
      .from(stores)
      .leftJoin(ratings, eq(stores.id, ratings.storeId))
      .leftJoin(owner, eq(stores.ownerId, owner.id))
      .groupBy(stores.id, owner.name);

    if (search) {
      const conditions = [];
      if (search.name) conditions.push(ilike(stores.name, `%${search.name}%`));
      if (search.address) conditions.push(ilike(stores.address, `%${search.address}%`));
      
      if (conditions.length > 0) {
        queryBuilder = queryBuilder.where(or(...conditions));
      }
    }

    // Add sorting
    if (sorting?.sortBy && sorting?.sortOrder) {
      const column = sorting.sortBy === 'name' ? stores.name :
                    sorting.sortBy === 'email' ? stores.email :
                    sorting.sortBy === 'address' ? stores.address :
                    stores.name; // default to name
      
      queryBuilder = sorting.sortOrder === 'asc' ? 
        queryBuilder.orderBy(asc(column)) : 
        queryBuilder.orderBy(desc(column));
    }

    const result = await queryBuilder;
    return result.map(row => ({
      ...row,
      totalRatings: Number(row.totalRatings) || 0,
      averageRating: row.averageRating ? Number(row.averageRating) : undefined,
      ownerName: row.ownerName || undefined,
    }));
  }

  async deleteStore(id: string): Promise<void> {
    await db.delete(stores).where(eq(stores.id, id));
  }

  async getRating(userId: string, storeId: string): Promise<Rating | undefined> {
    const [rating] = await db
      .select()
      .from(ratings)
      .where(and(eq(ratings.userId, userId), eq(ratings.storeId, storeId)));
    return rating || undefined;
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const [rating] = await db
      .insert(ratings)
      .values(insertRating)
      .returning();
    return rating;
  }

  async updateRating(userId: string, storeId: string, ratingValue: number): Promise<Rating> {
    const [rating] = await db
      .update(ratings)
      .set({ 
        rating: ratingValue,
        updatedAt: new Date(),
      })
      .where(and(eq(ratings.userId, userId), eq(ratings.storeId, storeId)))
      .returning();
    return rating;
  }

  async getStoreRatings(storeId: string): Promise<RatingWithUser[]> {
    const result = await db
      .select({
        id: ratings.id,
        userId: ratings.userId,
        storeId: ratings.storeId,
        rating: ratings.rating,
        createdAt: ratings.createdAt,
        updatedAt: ratings.updatedAt,
        user: {
          name: users.name,
          email: users.email,
        },
      })
      .from(ratings)
      .innerJoin(users, eq(ratings.userId, users.id))
      .where(eq(ratings.storeId, storeId))
      .orderBy(desc(ratings.createdAt));

    return result;
  }

  async getSystemStats(): Promise<{ totalUsers: number; totalStores: number; totalRatings: number }> {
    const [userCount] = await db.select({ count: count() }).from(users);
    const [storeCount] = await db.select({ count: count() }).from(stores);
    const [ratingCount] = await db.select({ count: count() }).from(ratings);

    return {
      totalUsers: Number(userCount.count),
      totalStores: Number(storeCount.count),
      totalRatings: Number(ratingCount.count),
    };
  }

  async getStoreStats(storeId: string): Promise<{ averageRating: number; totalRatings: number; fiveStarRatings: number; monthlyRatings: number }> {
    const [stats] = await db
      .select({
        averageRating: avg(ratings.rating),
        totalRatings: count(ratings.id),
      })
      .from(ratings)
      .where(eq(ratings.storeId, storeId));

    const [fiveStarStats] = await db
      .select({ count: count() })
      .from(ratings)
      .where(and(eq(ratings.storeId, storeId), eq(ratings.rating, 5)));

    const thisMonth = new Date();
    thisMonth.setDate(1);
    const [monthlyStats] = await db
      .select({ count: count() })
      .from(ratings)
      .where(and(eq(ratings.storeId, storeId), eq(ratings.createdAt, thisMonth)));

    return {
      averageRating: Number(stats.averageRating) || 0,
      totalRatings: Number(stats.totalRatings) || 0,
      fiveStarRatings: Number(fiveStarStats.count) || 0,
      monthlyRatings: Number(monthlyStats.count) || 0,
    };
  }
}

export const storage = new DatabaseStorage();
