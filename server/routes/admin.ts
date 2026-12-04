import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.ts';
import { db } from '../db/store.ts';
import {
  hashPassword,
  requireAdmin,
  signToken,
  verifyPassword,
  verifySecretConstantTime,
} from '../utils/auth.ts';

const router = Router();

const claimSchema = z.object({
  password: z
    .string()
    .min(8, 'Admin passcode must be at least 8 characters long.')
    .max(100),
});

const adminLoginSchema = z.object({
  passcode: z.string().min(1, 'Admin passcode is required.').max(120),
});

const orderStatusSchema = z.object({
  status: z.enum(['confirmed', 'kitchen_prep', 'chilled_transit', 'delivered']),
});

const subscriptionUpdateSchema = z.object({
  status: z.enum(['active', 'paused', 'cancelled']).optional(),
  nextDeliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Delivery date must use YYYY-MM-DD format.')
    .optional(),
});

const safeImageUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => (val.startsWith('/') && !val.startsWith('//')) || val.startsWith('https://'),
    'Image URL must be a relative asset path (/...) or an https:// URL.'
  );

const createRecipeSchema = z.object({
  name: z.string().trim().min(3).max(80),
  proteinSource: z.string().trim().min(2).max(40),
  tagline: z.string().trim().min(5).max(160),
  description: z.string().trim().min(10).max(500),
  imageUrl: safeImageUrlSchema,
  cookingTempC: z.number().min(60).max(100),
  kcalPer100g: z.number().min(80).max(300),
  pricePer100g: z.number().min(0.5).max(10),
  ingredients: z.array(z.string().trim().min(2).max(80)).min(2).max(12),
  guaranteedAnalysis: z.object({
    proteinMin: z.number().min(1).max(60),
    fatMin: z.number().min(1).max(40),
    fiberMax: z.number().min(0.1).max(20),
    moistureMax: z.number().min(20).max(90),
  }),
  allergens: z.array(z.string().trim().min(1).max(30)).max(10),
  dietaryTags: z.array(z.string().trim().min(2).max(40)).min(1).max(8),
  lifeStages: z.array(z.enum(['Puppy', 'Adult', 'Senior'])).min(1).max(3),
});

const updateRecipeSchema = z.object({
  name: z.string().trim().min(3).max(80).optional(),
  tagline: z.string().trim().min(5).max(160).optional(),
  cookingTempC: z.number().min(60).max(100).optional(),
  kcalPer100g: z.number().min(80).max(300).optional(),
  pricePer100g: z.number().min(0.5).max(10).optional(),
  dietaryTags: z.array(z.string().trim().min(2).max(40)).min(1).max(8).optional(),
});

function buildAdminSession() {
  const adminUser = {
    id: 'kitchen-admin',
    name: 'Kitchen Admin',
    email: 'admin@larderandhound.com',
    role: 'admin' as const,
    createdAt: new Date().toISOString(),
  };

  const token = signToken({
    userId: adminUser.id,
    email: adminUser.email,
    name: adminUser.name,
    role: 'admin',
  });

  return { token, user: adminUser };
}

router.get('/auth/status', async (_req, res) => {
  if (env.adminPasscode) {
    res.json({ configured: true, mode: 'env' as const });
    return;
  }
  const claimedHash = await db.getAdminPasscodeHash();
  res.json({
    configured: Boolean(claimedHash),
    mode: claimedHash ? ('claimed' as const) : ('unclaimed' as const),
  });
});

router.post('/auth/claim', async (req, res) => {
  if (env.adminPasscode) {
    res.status(403).json({
      error: 'Admin passcode is managed by environment configuration and cannot be claimed here.',
    });
    return;
  }

  const parsed = claimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid passcode.' });
    return;
  }

  const hashed = hashPassword(parsed.data.password);
  const claimed = await db.claimAdminPasscodeHash(hashed);
  if (!claimed) {
    res.status(409).json({
      error: 'Admin access has already been claimed. Please sign in with your admin passcode.',
    });
    return;
  }

  res.status(201).json(buildAdminSession());
});

router.post('/auth/login', async (req, res) => {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Passcode is required.' });
    return;
  }

  const { passcode } = parsed.data;

  if (env.adminPasscode) {
    if (!verifySecretConstantTime(passcode, env.adminPasscode)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    res.json(buildAdminSession());
    return;
  }

  const claimedHash = await db.getAdminPasscodeHash();
  if (!claimedHash) {
    res.status(409).json({
      error: 'No admin passcode configured yet. Claim first-run admin access first.',
    });
    return;
  }

  if (!verifyPassword(passcode, claimedHash)) {
    res.status(401).json({ error: 'Invalid admin passcode.' });
    return;
  }

  res.json(buildAdminSession());
});

router.get('/overview', requireAdmin, async (_req, res) => {
  const [customers, dogs, subscriptions, orders, recipes] = await Promise.all([
    db.listAllUsers(),
    db.listAllDogs(),
    db.listAllSubscriptions(),
    db.listAllOrders(),
    db.listRecipes(),
  ]);

  const activeSubs = subscriptions.filter((s) => s.status === 'active');
  const pausedSubs = subscriptions.filter((s) => s.status === 'paused');

  // Normalized 28-day recurring revenue across active plans
  const monthlyRecurringRevenue = Number(
    activeSubs
      .reduce((sum, sub) => {
        const cyclesPer28Days = sub.cadence === 'weekly' ? 4 : sub.cadence === 'biweekly' ? 2 : 1;
        return sum + sub.totalPrice * cyclesPer28Days;
      }, 0)
      .toFixed(2)
  );

  const totalOrderRevenue = Number(
    orders.reduce((sum, ord) => sum + ord.totalPrice, 0).toFixed(2)
  );

  const dailyCookedGrams = activeSubs.reduce((sum, sub) => sum + sub.dailyGrams, 0);
  const dailyPouches = activeSubs.length * 2;
  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'kitchen_prep'
  ).length;

  // Compute live kitchen batch prep quantities per recipe across active subscriptions
  const recipeMap = new Map(recipes.map((r) => [r.slug, r]));
  const batchAccumulator = new Map<
    string,
    { slug: string; name: string; proteinSource: string; dailyGrams: number; activeDogsCount: number }
  >();

  for (const r of recipes) {
    batchAccumulator.set(r.slug, {
      slug: r.slug,
      name: r.name,
      proteinSource: r.proteinSource,
      dailyGrams: 0,
      activeDogsCount: 0,
    });
  }

  for (const sub of activeSubs) {
    const validSlugs = sub.recipeSlugs.filter((slug) => recipeMap.has(slug));
    const count = Math.max(1, validSlugs.length);
    const gramsPerRecipe = sub.dailyGrams / count;
    for (const slug of validSlugs) {
      const entry = batchAccumulator.get(slug);
      if (entry) {
        entry.dailyGrams += gramsPerRecipe;
        entry.activeDogsCount += 1;
      }
    }
  }

  const kitchenBatch = Array.from(batchAccumulator.values()).map((item) => ({
    slug: item.slug,
    name: item.name,
    proteinSource: item.proteinSource,
    dailyGrams: Math.round(item.dailyGrams),
    weeklyKg: Number(((item.dailyGrams * 7) / 1000).toFixed(2)),
    activeDogsCount: item.activeDogsCount,
  }));

  res.json({
    metrics: {
      totalCustomers: customers.length,
      totalDogs: dogs.length,
      activeSubscriptions: activeSubs.length,
      pausedSubscriptions: pausedSubs.length,
      totalSubscriptions: subscriptions.length,
      monthlyRecurringRevenue,
      totalOrderRevenue,
      dailyCookedGrams,
      dailyPouches,
      pendingOrdersCount,
      totalOrders: orders.length,
    },
    kitchenBatch,
    orders,
    subscriptions,
    recipes,
    customers: customers.map((c) => ({
      id: c._id,
      name: c.name,
      email: c.email,
      role: c.role,
      createdAt: c.createdAt,
    })),
    dogs,
  });
});

router.patch('/orders/:id/status', requireAdmin, async (req, res) => {
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order fulfillment status.' });
    return;
  }

  const updated = await db.adminUpdateOrderStatus(req.params.id, parsed.data.status);
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: updated });
});

router.patch('/subscriptions/:id', requireAdmin, async (req, res) => {
  const parsed = subscriptionUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid subscription update.' });
    return;
  }

  const updates: { status?: 'active' | 'paused' | 'cancelled'; nextDeliveryDate?: string } = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.nextDeliveryDate) updates.nextDeliveryDate = parsed.data.nextDeliveryDate;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: 'No updates provided.' });
    return;
  }

  const updated = await db.adminUpdateSubscription(req.params.id, updates);
  if (!updated) {
    res.status(404).json({ error: 'Subscription not found.' });
    return;
  }
  res.json({ subscription: updated });
});

router.post('/recipes', requireAdmin, async (req, res) => {
  const parsed = createRecipeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid recipe data.' });
    return;
  }

  const baseSlug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  const existing = await db.findRecipeBySlug(baseSlug);
  const slug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const recipe = await db.createRecipe({
    ...parsed.data,
    slug,
  });

  res.status(201).json({ recipe });
});

router.patch('/recipes/:id', requireAdmin, async (req, res) => {
  const parsed = updateRecipeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid recipe update.' });
    return;
  }

  const updated = await db.updateRecipe(req.params.id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Recipe not found.' });
    return;
  }
  res.json({ recipe: updated });
});

export default router;
