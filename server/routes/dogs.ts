import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAuth } from '../utils/auth.ts';
import { calculateDogPortion } from '../utils/nutrition.ts';

const router = Router();

const dogSchema = z.object({
  name: z.string().trim().min(1, 'Dog name is required.').max(40),
  breed: z.string().trim().min(1, 'Breed is required.').max(80),
  weight: z.number().min(2).max(250),
  weightUnit: z.enum(['lbs', 'kg']).default('lbs'),
  ageStage: z.enum(['puppy', 'adult', 'senior']).default('adult'),
  activityLevel: z.enum(['low', 'moderate', 'active', 'working']).default('moderate'),
  bodyCondition: z.enum(['underweight', 'ideal', 'overweight']).default('ideal'),
  neutered: z.boolean().default(true),
  sensitivities: z.array(z.string().trim().max(30)).max(6).default([]),
});

router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res) => {
  const dogs = await db.listDogsByUser(req.user!.userId);
  res.json({ dogs });
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  const parsed = dogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid dog profile.' });
    return;
  }

  const recipes = await db.listRecipes();
  const calc = calculateDogPortion(
    {
      dogName: parsed.data.name,
      breed: parsed.data.breed,
      weight: parsed.data.weight,
      weightUnit: parsed.data.weightUnit,
      ageStage: parsed.data.ageStage,
      activityLevel: parsed.data.activityLevel,
      bodyCondition: parsed.data.bodyCondition,
      neutered: parsed.data.neutered,
      planType: 'full',
      cadence: 'biweekly',
      sensitivities: parsed.data.sensitivities,
      selectedRecipeSlugs: [],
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

  const dog = await db.createDog({
    userId: req.user!.userId,
    name: parsed.data.name,
    breed: parsed.data.breed,
    weight: parsed.data.weight,
    weightUnit: parsed.data.weightUnit,
    ageStage: parsed.data.ageStage,
    activityLevel: parsed.data.activityLevel,
    bodyCondition: parsed.data.bodyCondition,
    neutered: parsed.data.neutered,
    sensitivities: parsed.data.sensitivities,
    dailyCalories: calc.dailyCalories,
    dailyGrams: calc.dailyGrams,
  });

  res.status(201).json({ dog });
});

router.patch('/:id', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  const existing = await db.findDogById(id);
  if (!existing || existing.userId !== req.user!.userId) {
    res.status(404).json({ error: 'Dog profile not found.' });
    return;
  }

  const parsed = dogSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update data.' });
    return;
  }

  const merged = {
    name: parsed.data.name ?? existing.name,
    breed: parsed.data.breed ?? existing.breed,
    weight: parsed.data.weight ?? existing.weight,
    weightUnit: parsed.data.weightUnit ?? existing.weightUnit,
    ageStage: parsed.data.ageStage ?? existing.ageStage,
    activityLevel: parsed.data.activityLevel ?? existing.activityLevel,
    bodyCondition: parsed.data.bodyCondition ?? existing.bodyCondition,
    neutered: parsed.data.neutered ?? existing.neutered,
    sensitivities: parsed.data.sensitivities ?? existing.sensitivities,
  };

  const recipes = await db.listRecipes();
  const calc = calculateDogPortion(
    {
      dogName: merged.name,
      breed: merged.breed,
      weight: merged.weight,
      weightUnit: merged.weightUnit,
      ageStage: merged.ageStage,
      activityLevel: merged.activityLevel,
      bodyCondition: merged.bodyCondition,
      neutered: merged.neutered,
      planType: 'full',
      cadence: 'biweekly',
      sensitivities: merged.sensitivities,
      selectedRecipeSlugs: [],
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

  const updated = await db.updateDog(id, req.user!.userId, {
    ...merged,
    dailyCalories: calc.dailyCalories,
    dailyGrams: calc.dailyGrams,
  });

  res.json({ dog: updated });
});

router.delete('/:id', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  const deleted = await db.deleteDog(id, req.user!.userId);
  if (!deleted) {
    res.status(404).json({ error: 'Dog profile not found.' });
    return;
  }
  res.json({ deleted: true });
});

export default router;
