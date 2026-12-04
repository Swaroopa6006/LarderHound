import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.ts';
import type {
  DogProfileEntity,
  OrderEntity,
  RecipeEntity,
  SubscriptionEntity,
  UserEntity,
} from '../models/schemas.ts';
import {
  AdminConfigModel,
  DogProfileModel,
  OrderModel,
  RecipeModel,
  SubscriptionModel,
  UserModel,
} from '../models/schemas.ts';
import { hashPassword } from '../utils/auth.ts';

interface LocalStoreData {
  users: UserEntity[];
  recipes: RecipeEntity[];
  dogs: DogProfileEntity[];
  subscriptions: SubscriptionEntity[];
  orders: OrderEntity[];
  adminConfig?: {
    passwordHash: string;
    updatedAt: string;
  };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'larder-hound-db.json');

let useMongo = false;
let localData: LocalStoreData = {
  users: [],
  recipes: [],
  dogs: [],
  subscriptions: [],
  orders: [],
};

function createObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function saveLocalData(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(localData, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function loadLocalData(): void {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
      localData = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
        dogs: Array.isArray(parsed.dogs) ? parsed.dogs : [],
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        adminConfig:
          parsed.adminConfig && typeof parsed.adminConfig.passwordHash === 'string'
            ? parsed.adminConfig
            : undefined,
      };
      return;
    } catch {
      // Corrupt store fallback
    }
  }
  localData = { users: [], recipes: [], dogs: [], subscriptions: [], orders: [] };
}

function addDaysIso(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

const SEED_RECIPES: Array<Omit<RecipeEntity, '_id'>> = [
  {
    slug: 'pasture-turkey-sweet-potato',
    name: 'Pasture Turkey & Sweet Potato',
    proteinSource: 'Turkey',
    tagline: 'Lean poultry with slow-roasted root carbs and garden greens',
    description:
      'Gently steamed human-grade turkey breast and heart paired with sweet potato cubes, sweet green peas, and flat-leaf parsley for calm digestion and sustained daily energy.',
    imageUrl: '/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg',
    cookingTempC: 82,
    kcalPer100g: 138,
    pricePer100g: 1.18,
    ingredients: [
      'USDA Pasture-Raised Turkey Breast & Heart',
      'Roasted Orange Sweet Potato',
      'Organic Green Peas',
      'Fresh Flat-Leaf Parsley',
      'Cold-Pressed Flaxseed Oil',
      'Canine Chelated Mineral & Taurine Premix',
    ],
    guaranteedAnalysis: {
      proteinMin: 12.4,
      fatMin: 5.8,
      fiberMax: 1.8,
      moistureMax: 72.0,
    },
    allergens: ['turkey', 'legumes'],
    dietaryTags: ['Chicken-Free', 'Beef-Free', 'Grain-Free', 'Sensitive Stomach'],
    lifeStages: ['Puppy', 'Adult', 'Senior'],
  },
  {
    slug: 'grass-fed-beef-pumpkin',
    name: 'Grass-Fed Beef & Roasted Pumpkin',
    proteinSource: 'Beef',
    tagline: 'Iron-rich pasture beef with soluble fiber pumpkin and Tuscan kale',
    description:
      'Slow-simmered grass-fed chuck and beef liver balanced with golden roasted pumpkin, shredded kale, and carrot coins to support lean muscle mass and coat luster.',
    imageUrl: '/src/assets/images/recipe_beef_pumpkin_1796122107042.jpg',
    cookingTempC: 84,
    kcalPer100g: 152,
    pricePer100g: 1.26,
    ingredients: [
      'USDA Grass-Fed Lean Beef & Liver',
      'Roasted Sugar Pumpkin',
      'Organic Tuscan Kale',
      'Steamed Carrot Coins',
      'Wild Anchovy Omega Oil',
      'Canine Chelated Mineral & Vitamin E Premix',
    ],
    guaranteedAnalysis: {
      proteinMin: 13.8,
      fatMin: 7.4,
      fiberMax: 1.6,
      moistureMax: 70.5,
    },
    allergens: ['beef'],
    dietaryTags: ['Chicken-Free', 'Grain-Free', 'High-Energy'],
    lifeStages: ['Puppy', 'Adult'],
  },
  {
    slug: 'wild-salmon-quinoa',
    name: 'Wild Alaskan Salmon & Quinoa',
    proteinSource: 'Fish',
    tagline: 'Omega-3 wild fish gently poached with sprouted quinoa and broccoli',
    description:
      'Wild-caught Alaskan pink salmon gently poached at 78°C alongside fluffy golden quinoa, tender broccoli florets, and diced carrots for skin, joint, and cognitive vitality.',
    imageUrl: '/src/assets/images/recipe_salmon_quinoa_1796122106844.jpg',
    cookingTempC: 78,
    kcalPer100g: 144,
    pricePer100g: 1.34,
    ingredients: [
      'Wild-Caught Alaskan Salmon Fillet',
      'Sprouted Golden Quinoa',
      'Steamed Broccoli Florets',
      'Diced Sweet Carrots',
      'Organic Dill & Kelp Meal',
      'Canine Chelated Calcium & Zinc Premix',
    ],
    guaranteedAnalysis: {
      proteinMin: 12.9,
      fatMin: 6.9,
      fiberMax: 1.9,
      moistureMax: 71.5,
    },
    allergens: ['fish', 'grains'],
    dietaryTags: ['Chicken-Free', 'Beef-Free', 'Skin & Coat', 'Senior Friendly'],
    lifeStages: ['Adult', 'Senior'],
  },
  {
    slug: 'pasture-lamb-zucchini',
    name: 'Pasture Lamb, Lentil & Zucchini',
    proteinSource: 'Lamb',
    tagline: 'Novel single-protein lamb with tender zucchini and butternut squash',
    description:
      'Crafted for dogs with poultry or beef sensitivities. Lean ground lamb gently braised with diced green zucchini, brown lentils, and sweet butternut squash.',
    imageUrl: '/src/assets/images/recipe_lamb_zucchini_1796122107934.jpg',
    cookingTempC: 83,
    kcalPer100g: 149,
    pricePer100g: 1.38,
    ingredients: [
      'Pasture-Raised Lean Lamb & Heart',
      'Diced Green Zucchini',
      'Tender Brown Lentils',
      'Roasted Butternut Squash',
      'Fresh Garden Parsley & Rosemary Extract',
      'Canine Chelated Mineral & Taurine Premix',
    ],
    guaranteedAnalysis: {
      proteinMin: 13.1,
      fatMin: 7.1,
      fiberMax: 2.1,
      moistureMax: 71.0,
    },
    allergens: ['lamb', 'legumes'],
    dietaryTags: ['Chicken-Free', 'Beef-Free', 'Novel Protein', 'Grain-Free'],
    lifeStages: ['Puppy', 'Adult', 'Senior'],
  },
];

function serializeDoc<T extends Record<string, any>>(doc: any): T {
  const obj = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
  return {
    ...obj,
    _id: String(obj._id),
    createdAt: obj.createdAt ? new Date(obj.createdAt).toISOString() : undefined,
    updatedAt: obj.updatedAt ? new Date(obj.updatedAt).toISOString() : undefined,
  } as T;
}

async function seedInitialData(): Promise<void> {
  const existingRecipes = await db.listRecipes();
  if (existingRecipes.length === 0) {
    if (useMongo) {
      await RecipeModel.insertMany(SEED_RECIPES);
    } else {
      localData.recipes = SEED_RECIPES.map((r) => ({ ...r, _id: createObjectId() }));
      saveLocalData();
    }
  }

  const demoEmail = 'maya@larderandhound.com';
  const existingDemo = await db.findUserByEmail(demoEmail);
  if (!existingDemo) {
    const demoUser = await db.createUser({
      name: 'Maya Chen',
      email: demoEmail,
      passwordHash: hashPassword('HoundKitchen2026!'),
      role: 'member',
    });

    const barnaby = await db.createDog({
      userId: demoUser._id,
      name: 'Barnaby',
      breed: 'Golden Retriever',
      weight: 62,
      weightUnit: 'lbs',
      ageStage: 'adult',
      activityLevel: 'active',
      bodyCondition: 'ideal',
      neutered: true,
      sensitivities: ['chicken'],
      dailyCalories: 1345,
      dailyGrams: 930,
    });

    const sub = await db.createSubscription({
      userId: demoUser._id,
      dogId: barnaby._id,
      dogName: barnaby.name,
      breed: barnaby.breed,
      weightLbs: 62,
      planType: 'full',
      cadence: 'biweekly',
      recipeSlugs: ['pasture-turkey-sweet-potato', 'wild-salmon-quinoa'],
      dailyCalories: 1345,
      dailyGrams: 930,
      boxPrice: 154.02,
      shippingPrice: 0,
      totalPrice: 154.02,
      status: 'active',
      nextDeliveryDate: addDaysIso(5),
      skippedDates: [],
      shippingAddress: {
        fullName: 'Maya Chen',
        street: '418 Cedarbrook Lane',
        city: 'Portland',
        state: 'OR',
        postalCode: '97205',
        phone: '503-555-0148',
      },
    });

    await db.createOrder({
      orderNumber: 'LH-1042',
      userId: demoUser._id,
      subscriptionId: sub._id,
      dogName: barnaby.name,
      breed: barnaby.breed,
      planType: 'full',
      cadence: 'biweekly',
      recipeNames: ['Pasture Turkey & Sweet Potato', 'Wild Alaskan Salmon & Quinoa'],
      dailyGrams: 930,
      pouchesCount: 28,
      boxPrice: 154.02,
      shippingPrice: 0,
      totalPrice: 154.02,
      status: 'chilled_transit',
      shippingAddress: sub.shippingAddress,
    });
  }
}

export async function initDatabase(): Promise<{ engine: 'mongodb' | 'local-document-store' }> {
  const hasValidMongoScheme = /^mongodb(\+srv)?:\/\/.+/i.test(env.mongodbUri);
  if (hasValidMongoScheme) {
    try {
      await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
      useMongo = true;
      await seedInitialData();
      return { engine: 'mongodb' };
    } catch {
      console.info('MongoDB server unreachable; using local persistent document store.');
    }
  }

  useMongo = false;
  loadLocalData();
  await seedInitialData();
  return { engine: 'local-document-store' };
}

export const db = {
  async listRecipes(): Promise<RecipeEntity[]> {
    if (useMongo) {
      const docs = await RecipeModel.find().lean();
      return docs.map((d) => serializeDoc<RecipeEntity>(d));
    }
    return [...localData.recipes];
  },

  async findRecipeBySlug(slug: string): Promise<RecipeEntity | null> {
    if (useMongo) {
      const doc = await RecipeModel.findOne({ slug }).lean();
      return doc ? serializeDoc<RecipeEntity>(doc) : null;
    }
    return localData.recipes.find((r) => r.slug === slug) || null;
  },

  async findUserByEmail(email: string): Promise<UserEntity | null> {
    const normalized = email.trim().toLowerCase();
    if (useMongo) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? serializeDoc<UserEntity>(doc) : null;
    }
    return localData.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<UserEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await UserModel.findById(id).lean();
      return doc ? serializeDoc<UserEntity>(doc) : null;
    }
    return localData.users.find((u) => u._id === id) || null;
  },

  async createUser(input: Omit<UserEntity, '_id' | 'createdAt'>): Promise<UserEntity> {
    if (useMongo) {
      const doc = await UserModel.create({
        ...input,
        email: input.email.trim().toLowerCase(),
      });
      return serializeDoc<UserEntity>(doc);
    }
    const created: UserEntity = {
      ...input,
      email: input.email.trim().toLowerCase(),
      _id: createObjectId(),
      createdAt: new Date().toISOString(),
    };
    localData.users.push(created);
    saveLocalData();
    return created;
  },

  async listDogsByUser(userId: string): Promise<DogProfileEntity[]> {
    if (useMongo) {
      const docs = await DogProfileModel.find({ userId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<DogProfileEntity>(d));
    }
    return localData.dogs
      .filter((d) => d.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findDogById(id: string): Promise<DogProfileEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await DogProfileModel.findById(id).lean();
      return doc ? serializeDoc<DogProfileEntity>(doc) : null;
    }
    return localData.dogs.find((d) => d._id === id) || null;
  },

  async createDog(
    input: Omit<DogProfileEntity, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<DogProfileEntity> {
    if (useMongo) {
      const doc = await DogProfileModel.create(input);
      return serializeDoc<DogProfileEntity>(doc);
    }
    const now = new Date().toISOString();
    const created: DogProfileEntity = {
      ...input,
      _id: createObjectId(),
      createdAt: now,
      updatedAt: now,
    };
    localData.dogs.push(created);
    saveLocalData();
    return created;
  },

  async updateDog(
    id: string,
    userId: string,
    updates: Partial<DogProfileEntity>
  ): Promise<DogProfileEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await DogProfileModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? serializeDoc<DogProfileEntity>(doc) : null;
    }
    const idx = localData.dogs.findIndex((d) => d._id === id && d.userId === userId);
    if (idx === -1) return null;
    localData.dogs[idx] = {
      ...localData.dogs[idx],
      ...updates,
      _id: localData.dogs[idx]._id,
      userId: localData.dogs[idx].userId,
      updatedAt: new Date().toISOString(),
    };
    saveLocalData();
    return localData.dogs[idx];
  },

  async deleteDog(id: string, userId: string): Promise<boolean> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return false;
      const res = await DogProfileModel.deleteOne({ _id: id, userId });
      return res.deletedCount === 1;
    }
    const before = localData.dogs.length;
    localData.dogs = localData.dogs.filter((d) => !(d._id === id && d.userId === userId));
    const removed = localData.dogs.length < before;
    if (removed) saveLocalData();
    return removed;
  },

  async listSubscriptionsByUser(userId: string): Promise<SubscriptionEntity[]> {
    if (useMongo) {
      const docs = await SubscriptionModel.find({ userId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<SubscriptionEntity>(d));
    }
    return localData.subscriptions
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findSubscriptionById(id: string, userId: string): Promise<SubscriptionEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await SubscriptionModel.findOne({ _id: id, userId }).lean();
      return doc ? serializeDoc<SubscriptionEntity>(doc) : null;
    }
    return localData.subscriptions.find((s) => s._id === id && s.userId === userId) || null;
  },

  async createSubscription(
    input: Omit<SubscriptionEntity, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<SubscriptionEntity> {
    if (useMongo) {
      const doc = await SubscriptionModel.create(input);
      return serializeDoc<SubscriptionEntity>(doc);
    }
    const now = new Date().toISOString();
    const created: SubscriptionEntity = {
      ...input,
      _id: createObjectId(),
      createdAt: now,
      updatedAt: now,
    };
    localData.subscriptions.push(created);
    saveLocalData();
    return created;
  },

  async updateSubscription(
    id: string,
    userId: string,
    updates: Partial<SubscriptionEntity>
  ): Promise<SubscriptionEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await SubscriptionModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? serializeDoc<SubscriptionEntity>(doc) : null;
    }
    const idx = localData.subscriptions.findIndex((s) => s._id === id && s.userId === userId);
    if (idx === -1) return null;
    localData.subscriptions[idx] = {
      ...localData.subscriptions[idx],
      ...updates,
      _id: localData.subscriptions[idx]._id,
      userId: localData.subscriptions[idx].userId,
      updatedAt: new Date().toISOString(),
    };
    saveLocalData();
    return localData.subscriptions[idx];
  },

  async listOrdersByUser(userId: string): Promise<OrderEntity[]> {
    if (useMongo) {
      const docs = await OrderModel.find({ userId }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<OrderEntity>(d));
    }
    return localData.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createOrder(input: Omit<OrderEntity, '_id' | 'createdAt'>): Promise<OrderEntity> {
    if (useMongo) {
      const doc = await OrderModel.create(input);
      return serializeDoc<OrderEntity>(doc);
    }
    const created: OrderEntity = {
      ...input,
      _id: createObjectId(),
      createdAt: new Date().toISOString(),
    };
    localData.orders.push(created);
    saveLocalData();
    return created;
  },

  async getAdminPasscodeHash(): Promise<string | null> {
    if (useMongo) {
      const doc = (await AdminConfigModel.findOne({ key: 'primary' }).lean()) as
        | { passwordHash?: string }
        | null;
      return doc?.passwordHash || null;
    }
    return localData.adminConfig?.passwordHash || null;
  },

  async claimAdminPasscodeHash(passwordHash: string): Promise<boolean> {
    if (useMongo) {
      try {
        const res = await AdminConfigModel.updateOne(
          { key: 'primary' },
          { $setOnInsert: { key: 'primary', passwordHash } },
          { upsert: true }
        );
        return Boolean(res.upsertedCount === 1);
      } catch {
        return false;
      }
    }
    if (localData.adminConfig?.passwordHash) {
      return false;
    }
    localData.adminConfig = {
      passwordHash,
      updatedAt: new Date().toISOString(),
    };
    saveLocalData();
    return true;
  },

  async listAllUsers(): Promise<Array<Omit<UserEntity, 'passwordHash'>>> {
    if (useMongo) {
      const docs = await UserModel.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<Omit<UserEntity, 'passwordHash'>>(d));
    }
    return [...localData.users]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ passwordHash: _ignored, ...safe }) => safe);
  },

  async listAllDogs(): Promise<DogProfileEntity[]> {
    if (useMongo) {
      const docs = await DogProfileModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<DogProfileEntity>(d));
    }
    return [...localData.dogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listAllSubscriptions(): Promise<SubscriptionEntity[]> {
    if (useMongo) {
      const docs = await SubscriptionModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<SubscriptionEntity>(d));
    }
    return [...localData.subscriptions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async adminUpdateSubscription(
    id: string,
    updates: Partial<SubscriptionEntity>
  ): Promise<SubscriptionEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await SubscriptionModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? serializeDoc<SubscriptionEntity>(doc) : null;
    }
    const idx = localData.subscriptions.findIndex((s) => s._id === id);
    if (idx === -1) return null;
    localData.subscriptions[idx] = {
      ...localData.subscriptions[idx],
      ...updates,
      _id: localData.subscriptions[idx]._id,
      userId: localData.subscriptions[idx].userId,
      updatedAt: new Date().toISOString(),
    };
    saveLocalData();
    return localData.subscriptions[idx];
  },

  async listAllOrders(): Promise<OrderEntity[]> {
    if (useMongo) {
      const docs = await OrderModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => serializeDoc<OrderEntity>(d));
    }
    return [...localData.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async adminUpdateOrderStatus(
    id: string,
    status: OrderEntity['status']
  ): Promise<OrderEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await OrderModel.findByIdAndUpdate(
        id,
        { $set: { status } },
        { new: true }
      ).lean();
      return doc ? serializeDoc<OrderEntity>(doc) : null;
    }
    const idx = localData.orders.findIndex((o) => o._id === id);
    if (idx === -1) return null;
    localData.orders[idx] = {
      ...localData.orders[idx],
      status,
    };
    saveLocalData();
    return localData.orders[idx];
  },

  async createRecipe(input: Omit<RecipeEntity, '_id'>): Promise<RecipeEntity> {
    if (useMongo) {
      const doc = await RecipeModel.create(input);
      return serializeDoc<RecipeEntity>(doc);
    }
    const created: RecipeEntity = {
      ...input,
      _id: createObjectId(),
    };
    localData.recipes.push(created);
    saveLocalData();
    return created;
  },

  async updateRecipe(
    id: string,
    updates: Partial<Omit<RecipeEntity, '_id' | 'slug'>>
  ): Promise<RecipeEntity | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await RecipeModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true }
      ).lean();
      return doc ? serializeDoc<RecipeEntity>(doc) : null;
    }
    const idx = localData.recipes.findIndex((r) => r._id === id);
    if (idx === -1) return null;
    localData.recipes[idx] = {
      ...localData.recipes[idx],
      ...updates,
      _id: localData.recipes[idx]._id,
      slug: localData.recipes[idx].slug,
    };
    saveLocalData();
    return localData.recipes[idx];
  },
};
