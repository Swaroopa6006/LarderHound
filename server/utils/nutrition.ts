export type WeightUnit = 'lbs' | 'kg';
export type AgeStage = 'puppy' | 'adult' | 'senior';
export type ActivityLevel = 'low' | 'moderate' | 'active' | 'working';
export type BodyCondition = 'underweight' | 'ideal' | 'overweight';
export type PlanType = 'full' | 'topper';
export type Cadence = 'weekly' | 'biweekly' | 'monthly';
export type BreedSize = 'toy' | 'small' | 'medium' | 'large' | 'giant';

export interface BreedInfo {
  name: string;
  sizeClass: BreedSize;
  metabolicFactor: number;
  typicalWeightLbs: number;
}

export const BREED_CATALOG: BreedInfo[] = [
  { name: 'Mixed Breed (Small, under 25 lbs)', sizeClass: 'small', metabolicFactor: 1.0, typicalWeightLbs: 18 },
  { name: 'Mixed Breed (Medium, 25–55 lbs)', sizeClass: 'medium', metabolicFactor: 1.0, typicalWeightLbs: 40 },
  { name: 'Mixed Breed (Large, 55–90 lbs)', sizeClass: 'large', metabolicFactor: 0.98, typicalWeightLbs: 68 },
  { name: 'Mixed Breed (Giant, 90+ lbs)', sizeClass: 'giant', metabolicFactor: 0.94, typicalWeightLbs: 105 },
  { name: 'Golden Retriever', sizeClass: 'large', metabolicFactor: 0.96, typicalWeightLbs: 65 },
  { name: 'Labrador Retriever', sizeClass: 'large', metabolicFactor: 0.94, typicalWeightLbs: 68 },
  { name: 'French Bulldog', sizeClass: 'small', metabolicFactor: 0.92, typicalWeightLbs: 24 },
  { name: 'German Shepherd', sizeClass: 'large', metabolicFactor: 1.04, typicalWeightLbs: 74 },
  { name: 'Poodle (Standard)', sizeClass: 'large', metabolicFactor: 1.02, typicalWeightLbs: 55 },
  { name: 'Poodle (Miniature)', sizeClass: 'small', metabolicFactor: 1.04, typicalWeightLbs: 16 },
  { name: 'Dachshund', sizeClass: 'small', metabolicFactor: 0.95, typicalWeightLbs: 18 },
  { name: 'Beagle', sizeClass: 'medium', metabolicFactor: 0.95, typicalWeightLbs: 26 },
  { name: 'Australian Shepherd', sizeClass: 'medium', metabolicFactor: 1.08, typicalWeightLbs: 50 },
  { name: 'Border Collie', sizeClass: 'medium', metabolicFactor: 1.1, typicalWeightLbs: 42 },
  { name: 'Cavalier King Charles Spaniel', sizeClass: 'small', metabolicFactor: 0.94, typicalWeightLbs: 16 },
  { name: 'Pembroke Welsh Corgi', sizeClass: 'medium', metabolicFactor: 0.94, typicalWeightLbs: 28 },
  { name: 'Boxer', sizeClass: 'large', metabolicFactor: 1.04, typicalWeightLbs: 65 },
  { name: 'Shih Tzu', sizeClass: 'toy', metabolicFactor: 0.96, typicalWeightLbs: 12 },
  { name: 'Yorkshire Terrier', sizeClass: 'toy', metabolicFactor: 1.04, typicalWeightLbs: 7 },
  { name: 'Chihuahua', sizeClass: 'toy', metabolicFactor: 1.02, typicalWeightLbs: 6 },
  { name: 'Siberian Husky', sizeClass: 'large', metabolicFactor: 1.05, typicalWeightLbs: 52 },
  { name: 'Bernese Mountain Dog', sizeClass: 'giant', metabolicFactor: 0.94, typicalWeightLbs: 95 },
  { name: 'Great Dane', sizeClass: 'giant', metabolicFactor: 0.92, typicalWeightLbs: 135 },
  { name: 'Rottweiler', sizeClass: 'giant', metabolicFactor: 0.95, typicalWeightLbs: 100 },
  { name: 'Doberman Pinscher', sizeClass: 'large', metabolicFactor: 1.05, typicalWeightLbs: 78 },
  { name: 'Vizsla', sizeClass: 'medium', metabolicFactor: 1.08, typicalWeightLbs: 52 },
  { name: 'Greyhound', sizeClass: 'large', metabolicFactor: 1.06, typicalWeightLbs: 68 },
  { name: 'Pug', sizeClass: 'small', metabolicFactor: 0.9, typicalWeightLbs: 17 },
  { name: 'Boston Terrier', sizeClass: 'small', metabolicFactor: 0.98, typicalWeightLbs: 19 },
  { name: 'Cockapoo', sizeClass: 'small', metabolicFactor: 1.0, typicalWeightLbs: 20 },
  { name: 'Goldendoodle', sizeClass: 'large', metabolicFactor: 1.0, typicalWeightLbs: 58 },
];

export interface RecipeNutritionInput {
  id: string;
  slug: string;
  name: string;
  kcalPer100g: number;
  pricePer100g: number;
  allergens: string[];
}

export interface PortionCalculationInput {
  dogName: string;
  breed: string;
  weight: number;
  weightUnit: WeightUnit;
  ageStage: AgeStage;
  activityLevel: ActivityLevel;
  bodyCondition: BodyCondition;
  neutered: boolean;
  planType: PlanType;
  cadence: Cadence;
  sensitivities: string[];
  selectedRecipeSlugs: string[];
}

export interface PortionCalculationResult {
  weightKg: number;
  weightLbs: number;
  sizeClass: BreedSize;
  rerKcal: number;
  dailyCalories: number;
  planDailyCalories: number;
  dailyGrams: number;
  amPouchGrams: number;
  pmPouchGrams: number;
  pouchesPerBox: number;
  daysPerBox: number;
  totalBoxGrams: number;
  dailyPrice: number;
  boxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  cadenceLabel: string;
  recommendedSlugs: string[];
  selectedRecipes: Array<{ slug: string; name: string; sharePercent: number }>;
  feedingGuidance: string;
}

const AGE_MULTIPLIER: Record<AgeStage, number> = {
  puppy: 2.0,
  adult: 1.6,
  senior: 1.35,
};

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  low: 0.85,
  moderate: 1.0,
  active: 1.18,
  working: 1.38,
};

const CONDITION_MULTIPLIER: Record<BodyCondition, number> = {
  underweight: 1.15,
  ideal: 1.0,
  overweight: 0.85,
};

const CADENCE_DAYS: Record<Cadence, { days: number; label: string }> = {
  weekly: { days: 7, label: 'Every 7 days' },
  biweekly: { days: 14, label: 'Every 14 days' },
  monthly: { days: 28, label: 'Every 28 days' },
};

export function findBreedInfo(breedName: string): BreedInfo {
  const normalized = breedName.trim().toLowerCase();
  const exact = BREED_CATALOG.find((b) => b.name.toLowerCase() === normalized);
  if (exact) return exact;
  return {
    name: breedName.trim() || 'Mixed Breed',
    sizeClass: 'medium',
    metabolicFactor: 1.0,
    typicalWeightLbs: 40,
  };
}

export function calculateDogPortion(
  input: PortionCalculationInput,
  allRecipes: RecipeNutritionInput[]
): PortionCalculationResult {
  const weightKg =
    input.weightUnit === 'lbs'
      ? Math.max(1, input.weight * 0.453592)
      : Math.max(1, input.weight);
  const weightLbs =
    input.weightUnit === 'lbs'
      ? Math.max(2, input.weight)
      : Math.max(2, input.weight / 0.453592);

  const breedInfo = findBreedInfo(input.breed);

  // Resting Energy Requirement (Veterinary NRC standard)
  const rerKcal = 70 * Math.pow(weightKg, 0.75);

  const neuterFactor = input.neutered ? 0.95 : 1.05;
  const rawDailyCalories =
    rerKcal *
    AGE_MULTIPLIER[input.ageStage] *
    ACTIVITY_MULTIPLIER[input.activityLevel] *
    CONDITION_MULTIPLIER[input.bodyCondition] *
    neuterFactor *
    breedInfo.metabolicFactor;

  const dailyCalories = Math.round(rawDailyCalories);
  const planMultiplier = input.planType === 'topper' ? 0.5 : 1.0;
  const planDailyCalories = Math.round(dailyCalories * planMultiplier);

  // Filter recipes compatible with user-specified sensitivities
  const normalizedSensitivities = input.sensitivities.map((s) => s.toLowerCase());
  const compatibleRecipes = allRecipes.filter((recipe) => {
    const recipeAllergens = recipe.allergens.map((a) => a.toLowerCase());
    return !normalizedSensitivities.some((sens) => recipeAllergens.includes(sens));
  });

  const fallbackPool = compatibleRecipes.length > 0 ? compatibleRecipes : allRecipes;

  const chosenRecipes =
    input.selectedRecipeSlugs.length > 0
      ? fallbackPool.filter((r) => input.selectedRecipeSlugs.includes(r.slug))
      : [];

  const finalRecipes =
    chosenRecipes.length > 0 ? chosenRecipes.slice(0, 3) : fallbackPool.slice(0, 2);

  const avgKcalPer100g =
    finalRecipes.reduce((sum, r) => sum + r.kcalPer100g, 0) / Math.max(1, finalRecipes.length);
  const avgPricePer100g =
    finalRecipes.reduce((sum, r) => sum + r.pricePer100g, 0) / Math.max(1, finalRecipes.length);

  // Portion in grams rounded to nearest 5g for kitchen pouch precision
  const rawDailyGrams = (planDailyCalories / avgKcalPer100g) * 100;
  const dailyGrams = Math.max(60, Math.round(rawDailyGrams / 5) * 5);

  const amPouchGrams = Math.round(dailyGrams / 2);
  const pmPouchGrams = dailyGrams - amPouchGrams;

  const cadenceInfo = CADENCE_DAYS[input.cadence];
  const daysPerBox = cadenceInfo.days;
  const pouchesPerBox = daysPerBox * 2;
  const totalBoxGrams = dailyGrams * daysPerBox;

  // Volume discount for larger / full plans
  const volumeDiscount = input.planType === 'full' ? 0.94 : 1.0;
  const rawDailyPrice = (dailyGrams / 100) * avgPricePer100g * volumeDiscount;
  const dailyPrice = Number(rawDailyPrice.toFixed(2));
  const boxPrice = Number((dailyPrice * daysPerBox).toFixed(2));
  const shippingPrice = boxPrice >= 75 ? 0 : 8.5;
  const totalPrice = Number((boxPrice + shippingPrice).toFixed(2));

  const sharePercent = Math.round(100 / finalRecipes.length);
  const selectedRecipes = finalRecipes.map((r, idx) => ({
    slug: r.slug,
    name: r.name,
    sharePercent:
      idx === finalRecipes.length - 1
        ? 100 - sharePercent * (finalRecipes.length - 1)
        : sharePercent,
  }));

  const stageNote =
    input.ageStage === 'puppy'
      ? 'Higher protein & DHA support for active growth.'
      : input.ageStage === 'senior'
        ? 'Moderated phosphorus & lean digestibility for senior joints.'
        : 'Balanced amino profile for sustained adult vitality.';

  const conditionNote =
    input.bodyCondition === 'overweight'
      ? 'Calibrated at a gentle 15% deficit for steady lean conditioning.'
      : input.bodyCondition === 'underweight'
        ? 'Includes a 15% caloric boost to support healthy weight gain.'
        : 'Portioned for ideal body-score maintenance.';

  return {
    weightKg: Number(weightKg.toFixed(1)),
    weightLbs: Math.round(weightLbs),
    sizeClass: breedInfo.sizeClass,
    rerKcal: Math.round(rerKcal),
    dailyCalories,
    planDailyCalories,
    dailyGrams,
    amPouchGrams,
    pmPouchGrams,
    pouchesPerBox,
    daysPerBox,
    totalBoxGrams,
    dailyPrice,
    boxPrice,
    shippingPrice,
    totalPrice,
    cadenceLabel: cadenceInfo.label,
    recommendedSlugs: compatibleRecipes.map((r) => r.slug),
    selectedRecipes,
    feedingGuidance: `${stageNote} ${conditionNote}`,
  };
}
