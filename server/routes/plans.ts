import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { BREED_CATALOG, calculateDogPortion } from '../utils/nutrition.ts';

const router = Router();

export const calculationSchema = z.object({
  dogName: z.string().trim().min(1, 'Dog name is required.').max(40),
  breed: z.string().trim().min(1, 'Breed is required.').max(80),
  weight: z.number().min(2, 'Weight must be at least 2.').max(250, 'Weight cannot exceed 250.'),
  weightUnit: z.enum(['lbs', 'kg']).default('lbs'),
  ageStage: z.enum(['puppy', 'adult', 'senior']).default('adult'),
  activityLevel: z.enum(['low', 'moderate', 'active', 'working']).default('moderate'),
  bodyCondition: z.enum(['underweight', 'ideal', 'overweight']).default('ideal'),
  neutered: z.boolean().default(true),
  planType: z.enum(['full', 'topper']).default('full'),
  cadence: z.enum(['weekly', 'biweekly', 'monthly']).default('biweekly'),
  sensitivities: z.array(z.string().trim().max(30)).max(6).default([]),
  selectedRecipeSlugs: z.array(z.string().trim().max(80)).max(4).default([]),
});

router.get('/breeds', (_req, res) => {
  res.json({ breeds: BREED_CATALOG });
});

router.post('/calculate', async (req, res) => {
  const parsed = calculationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid nutrition inputs.' });
    return;
  }

  const recipes = await db.listRecipes();
  const result = calculateDogPortion(
    parsed.data,
    recipes.map((r) => ({
      id: r._id,
      slug: r.slug,
      name: r.name,
      kcalPer100g: r.kcalPer100g,
      pricePer100g: r.pricePer100g,
      allergens: r.allergens,
    }))
  );

  res.json({ calculation: result });
});

export default router;
