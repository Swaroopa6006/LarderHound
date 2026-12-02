import { Router } from 'express';
import { db } from '../db/store.ts';

const router = Router();

router.get('/', async (_req, res) => {
  const recipes = await db.listRecipes();
  res.json({ recipes });
});

router.get('/:slug', async (req, res) => {
  const slug = String(req.params.slug || '').trim();
  if (!slug || slug.length > 100) {
    res.status(400).json({ error: 'Invalid recipe slug.' });
    return;
  }
  const recipe = await db.findRecipeBySlug(slug);
  if (!recipe) {
    res.status(404).json({ error: 'Recipe not found.' });
    return;
  }
  res.json({ recipe });
});

export default router;
