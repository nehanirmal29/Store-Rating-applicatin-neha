import type { Express } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcryptjs";
import { storage } from "./storage";
import { authenticateToken, generateToken, requireAdmin, requireStoreOwner, AuthRequest } from "./middleware/auth";
import { insertUserSchema, insertStoreSchema, insertRatingSchema, loginSchema, changePasswordSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Auth routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const token = generateToken({ id: user.id, email: user.email, role: user.role });
      
      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          address: user.address,
        }
      });
    } catch (error) {
      res.status(400).json({ message: 'Validation error', error });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      const token = generateToken({ id: user.id, email: user.email, role: user.role });
      
      res.status(201).json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          address: user.address,
        }
      });
    } catch (error) {
      res.status(400).json({ message: 'Validation error', error });
    }
  });

  app.post('/api/auth/change-password', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
      
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateUserPassword(user.id, hashedPassword);

      res.json({ message: 'Password updated successfully' });
    } catch (error) {
      res.status(400).json({ message: 'Validation error', error });
    }
  });

  // User routes
  app.get('/api/users', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { name, email, address, role, sortBy, sortOrder } = req.query;
      const filters = {
        name: name as string,
        email: email as string,
        address: address as string,
        role: role as string,
      };
      const sorting = {
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
      };
      
      const users = await storage.getUsers(filters, sorting);
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch users', error });
    }
  });

  app.post('/api/users', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }

      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ message: 'Validation error', error });
    }
  });

  app.delete('/api/users/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      await storage.deleteUser(req.params.id);
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete user', error });
    }
  });

  // Store routes
  app.get('/api/stores', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { name, address, sortBy, sortOrder } = req.query;
      const search = {
        name: name as string,
        address: address as string,
      };
      const sorting = {
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
      };
      
      const stores = await storage.getStores(search, sorting);
      
      // For normal users, add their rating for each store
      if (req.user!.role === 'normal') {
        const storesWithMyRating = await Promise.all(stores.map(async (store) => {
          const myRating = await storage.getRating(req.user!.id, store.id);
          return {
            ...store,
            myRating: myRating?.rating,
          };
        }));
        return res.json(storesWithMyRating);
      }
      
      res.json(stores);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch stores', error });
    }
  });

  app.post('/api/stores', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const storeData = insertStoreSchema.parse(req.body);
      
      const existingStore = await storage.getStoreByEmail(storeData.email);
      if (existingStore) {
        return res.status(400).json({ message: 'Store already exists with this email' });
      }

      const store = await storage.createStore(storeData);
      res.status(201).json(store);
    } catch (error) {
      res.status(400).json({ message: 'Validation error', error });
    }
  });

  app.delete('/api/stores/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      await storage.deleteStore(req.params.id);
      res.json({ message: 'Store deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete store', error });
    }
  });

  // Rating routes
  app.post('/api/ratings', authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (req.user!.role !== 'normal') {
        return res.status(403).json({ message: 'Only normal users can submit ratings' });
      }

      const { storeId, rating } = insertRatingSchema.parse({
        ...req.body,
        userId: req.user!.id,
      });

      // Check if rating already exists
      const existingRating = await storage.getRating(req.user!.id, storeId);
      
      let result;
      if (existingRating) {
        result = await storage.updateRating(req.user!.id, storeId, rating);
      } else {
        result = await storage.createRating({
          userId: req.user!.id,
          storeId,
          rating,
        });
      }

      res.json(result);
    } catch (error) {
      res.status(400).json({ message: 'Validation error', error });
    }
  });

  // Store owner routes
  app.get('/api/store-owner/store', authenticateToken, requireStoreOwner, async (req: AuthRequest, res) => {
    try {
      const store = await storage.getStoreByOwnerId(req.user!.id);
      if (!store) {
        return res.status(404).json({ message: 'Store not found' });
      }

      const stats = await storage.getStoreStats(store.id);
      res.json({ ...store, ...stats });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch store', error });
    }
  });

  app.get('/api/store-owner/ratings', authenticateToken, requireStoreOwner, async (req: AuthRequest, res) => {
    try {
      const store = await storage.getStoreByOwnerId(req.user!.id);
      if (!store) {
        return res.status(404).json({ message: 'Store not found' });
      }

      const ratings = await storage.getStoreRatings(store.id);
      res.json(ratings);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch ratings', error });
    }
  });

  // Admin statistics
  app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const stats = await storage.getSystemStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch statistics', error });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
