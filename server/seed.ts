import bcrypt from "bcryptjs";
import { db } from "./db";
import { users, stores, ratings } from "@shared/schema";

async function seed() {
  try {
    console.log("Seeding database...");

    // Create admin user
    const hashedPassword = await bcrypt.hash("Admin123!", 12);
    const [adminUser] = await db.insert(users).values({
      name: "System Administrator",
      email: "admin@storerate.com", 
      address: "123 Admin Street, Admin City",
      password: hashedPassword,
      role: "admin"
    }).returning();

    // Create store owners
    const storeOwnerPassword = await bcrypt.hash("StoreOwner123!", 12);
    const [storeOwner1] = await db.insert(users).values({
      name: "John's Store Owner",
      email: "john@example.com",
      address: "456 Store Lane, Store City", 
      password: storeOwnerPassword,
      role: "store_owner"
    }).returning();

    const [storeOwner2] = await db.insert(users).values({
      name: "Sarah's Market Owner",
      email: "sarah@example.com",
      address: "789 Market Avenue, Market Town",
      password: storeOwnerPassword,
      role: "store_owner"
    }).returning();

    // Create normal users
    const normalPassword = await bcrypt.hash("NormalUser123!", 12);
    const [normalUser1] = await db.insert(users).values({
      name: "Alice Johnson Customer",
      email: "alice@customer.com",
      address: "321 Customer Road, Customer City",
      password: normalPassword,
      role: "normal"
    }).returning();

    const [normalUser2] = await db.insert(users).values({
      name: "Bob Smith Customer",
      email: "bob@customer.com", 
      address: "654 Buyer Street, Buyer Town",
      password: normalPassword,
      role: "normal"
    }).returning();

    // Create stores
    const [store1] = await db.insert(stores).values({
      name: "John's Electronics Store",
      email: "shop@johnselectronics.com",
      address: "100 Electronics Blvd, Tech City",
      ownerId: storeOwner1.id
    }).returning();

    const [store2] = await db.insert(stores).values({
      name: "Sarah's Fresh Market",
      email: "info@sarahsfresh.com",
      address: "200 Fresh Street, Green Valley",
      ownerId: storeOwner2.id  
    }).returning();

    const [store3] = await db.insert(stores).values({
      name: "Downtown Books & Coffee",
      email: "hello@downtownbooks.com",
      address: "300 Book Avenue, Literature District",
      ownerId: storeOwner1.id
    }).returning();

    // Create ratings
    await db.insert(ratings).values([
      {
        userId: normalUser1.id,
        storeId: store1.id,
        rating: 5
      },
      {
        userId: normalUser2.id,
        storeId: store1.id,
        rating: 4
      },
      {
        userId: normalUser1.id,
        storeId: store2.id,
        rating: 5
      },
      {
        userId: normalUser2.id,
        storeId: store2.id,
        rating: 5
      },
      {
        userId: normalUser1.id,
        storeId: store3.id,
        rating: 3
      }
    ]);

    console.log("Database seeded successfully!");
    console.log("Admin login: admin@storerate.com / Admin123!");
    console.log("Store Owner login: john@example.com / StoreOwner123!");  
    console.log("Normal User login: alice@customer.com / NormalUser123!");

  } catch (error) {
    console.error("Seeding failed:", error);
  }
}

seed();