import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAuth } from '../utils/auth.ts';
import { calculateDogPortion } from '../utils/nutrition.ts';

const router = Router();

const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Recipient name is required.').max(80),
  street: z.string().trim().min(4, 'Street address is required.').max(140),
  city: z.string().trim().min(2, 'City is required.').max(80),
  state: z.string().trim().min(2, 'State/Province is required.').max(40),
  postalCode: z.string().trim().min(3, 'Postal code is required.').max(20),
  phone: z.string().trim().min(7, 'Phone number is required.').max(24),
});

const createSubscriptionSchema = z.object({
  dogName: z.string().trim().min(1).max(40),
  breed: z.string().trim().min(1).max(80),
  weight: z.number().min(2).max(250),
  weightUnit: z.enum(['lbs', 'kg']).default('lbs'),
  ageStage: z.enum(['puppy', 'adult', 'senior']).default('adult'),
  activityLevel: z.enum(['low', 'moderate', 'active', 'working']).default('moderate'),
  bodyCondition: z.enum(['underweight', 'ideal', 'overweight']).default('ideal'),
  neutered: z.boolean().default(true),
  sensitivities: z.array(z.string().trim().max(30)).max(6).default([]),
  planType: z.enum(['full', 'topper']).default('full'),
  cadence: z.enum(['weekly', 'biweekly', 'monthly']).default('biweekly'),
  recipeSlugs: z.array(z.string().trim().max(80)).min(1).max(3),
  shippingAddress: addressSchema,
});

const updateSubscriptionSchema = z.object({
  action: z.enum(['pause', 'resume', 'cancel', 'skip_next', 'update_plan']),
  cadence: z.enum(['weekly', 'biweekly', 'monthly']).optional(),
  planType: z.enum(['full', 'topper']).optional(),
  recipeSlugs: z.array(z.string().trim().max(80)).min(1).max(3).optional(),
});

function addDaysIso(baseIso: string, days: number): string {
  const base = new Date(baseIso);
  const ts = Number.isNaN(base.getTime()) ? Date.now() : base.getTime();
  return new Date(ts + days * 86400000).toISOString().slice(0, 10);
}

router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res) => {
  const subscriptions = await db.listSubscriptionsByUser(req.user!.userId);
  res.json({ subscriptions });
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  const parsed = createSubscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid subscription payload.' });
    return;
  }

  const data = parsed.data;
  const recipes = await db.listRecipes();
  const calc = calculateDogPortion(
    {
      dogName: data.dogName,
      breed: data.breed,
      weight: data.weight,
      weightUnit: data.weightUnit,
      ageStage: data.ageStage,
      activityLevel: data.activityLevel,
      bodyCondition: data.bodyCondition,
      neutered: data.neutered,
      planType: data.planType,
      cadence: data.cadence,
      sensitivities: data.sensitivities,
      selectedRecipeSlugs: data.recipeSlugs,
    },
    recipes.map((r) => ({
      id: r._id,
      slug: r.slug,
      name: r.name,
      kcalPer100g: r.kcalPer100g,
      pricePer100g: r.pricePer100g,
      allergens: r.allergens,
    }))
  );

  // Create or associate dog profile
  const dog = await db.createDog({
    userId: req.user!.userId,
    name: data.dogName,
    breed: data.breed,
    weight: data.weight,
    weightUnit: data.weightUnit,
    ageStage: data.ageStage,
    activityLevel: data.activityLevel,
    bodyCondition: data.bodyCondition,
    neutered: data.neutered,
    sensitivities: data.sensitivities,
    dailyCalories: calc.dailyCalories,
    dailyGrams: calc.dailyGrams,
  });

  const nextDeliveryDate = addDaysIso(new Date().toISOString().slice(0, 10), 4);
  const selectedSlugs = calc.selectedRecipes.map((r) => r.slug);

  const subscription = await db.createSubscription({
    userId: req.user!.userId,
    dogId: dog._id,
    dogName: dog.name,
    breed: dog.breed,
    weightLbs: calc.weightLbs,
    planType: data.planType,
    cadence: data.cadence,
    recipeSlugs: selectedSlugs,
    dailyCalories: calc.planDailyCalories,
    dailyGrams: calc.dailyGrams,
    boxPrice: calc.boxPrice,
    shippingPrice: calc.shippingPrice,
    totalPrice: calc.totalPrice,
    status: 'active',
    nextDeliveryDate,
    skippedDates: [],
    shippingAddress: data.shippingAddress,
  });

  const orderNumber = `LH-${crypto.randomInt(1100, 9999)}`;
  const order = await db.createOrder({
    orderNumber,
    userId: req.user!.userId,
    subscriptionId: subscription._id,
    dogName: dog.name,
    breed: dog.breed,
    planType: data.planType,
    cadence: data.cadence,
    recipeNames: calc.selectedRecipes.map((r) => r.name),
    dailyGrams: calc.dailyGrams,
    pouchesCount: calc.pouchesPerBox,
    boxPrice: calc.boxPrice,
    shippingPrice: calc.shippingPrice,
    totalPrice: calc.totalPrice,
    status: 'confirmed',
    shippingAddress: data.shippingAddress,
  });

  res.status(201).json({ subscription, dog, order });
});

router.patch('/:id', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  const existing = await db.findSubscriptionById(id, req.user!.userId);
  if (!existing) {
    res.status(404).json({ error: 'Subscription not found.' });
    return;
  }

  const parsed = updateSubscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update request.' });
    return;
  }

  const { action, cadence, planType, recipeSlugs } = parsed.data;
  let updates: Record<string, unknown> = {};

  if (action === 'pause') {
    updates = { status: 'paused' };
  } else if (action === 'resume') {
    updates = {
      status: 'active',
      nextDeliveryDate: addDaysIso(new Date().toISOString().slice(0, 10), 4),
    };
  } else if (action === 'cancel') {
    updates = { status: 'cancelled' };
  } else if (action === 'skip_next') {
    const cadenceStep = existing.cadence === 'weekly' ? 7 : existing.cadence === 'biweekly' ? 14 : 28;
    updates = {
      skippedDates: [...existing.skippedDates, existing.nextDeliveryDate],
      nextDeliveryDate: addDaysIso(existing.nextDeliveryDate, cadenceStep),
    };
  } else if (action === 'update_plan') {
    const dog = await db.findDogById(existing.dogId);
    const recipes = await db.listRecipes();
    const nextCadence = cadence ?? existing.cadence;
    const nextPlanType = planType ?? existing.planType;
    const nextRecipeSlugs = recipeSlugs ?? existing.recipeSlugs;

    const calc = calculateDogPortion(
      {
        dogName: existing.dogName,
        breed: existing.breed,
        weight: dog?.weight ?? existing.weightLbs,
        weightUnit: dog?.weightUnit ?? 'lbs',
        ageStage: dog?.ageStage ?? 'adult',
        activityLevel: dog?.activityLevel ?? 'moderate',
        bodyCondition: dog?.bodyCondition ?? 'ideal',
        neutered: dog?.neutered ?? true,
        planType: nextPlanType,
        cadence: nextCadence,
        sensitivities: dog?.sensitivities ?? [],
        selectedRecipeSlugs: nextRecipeSlugs,
      },
      recipes.map((r) => ({
        id: r._id,
        slug: r.slug,
        name: r.name,
        kcalPer100g: r.kcalPer100g,
        pricePer100g: r.pricePer100g,
        allergens: r.allergens,
      }))
    );

    updates = {
      cadence: nextCadence,
      planType: nextPlanType,
      recipeSlugs: calc.selectedRecipes.map((r) => r.slug),
      dailyCalories: calc.planDailyCalories,
      dailyGrams: calc.dailyGrams,
      boxPrice: calc.boxPrice,
      shippingPrice: calc.shippingPrice,
      totalPrice: calc.totalPrice,
    };
  }

  const updated = await db.updateSubscription(id, req.user!.userId, updates);
  res.json({ subscription: updated });
});

export default router;
