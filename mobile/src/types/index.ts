export type WeightUnit = 'lbs' | 'kg';
export type AgeStage = 'puppy' | 'adult' | 'senior';
export type ActivityLevel = 'low' | 'moderate' | 'active' | 'working';
export type BodyCondition = 'underweight' | 'ideal' | 'overweight';
export type PlanType = 'full' | 'topper';
export type Cadence = 'weekly' | 'biweekly' | 'monthly';
export type BreedSize = 'toy' | 'small' | 'medium' | 'large' | 'giant';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'member' | 'admin';
  createdAt: string;
}

export interface Recipe {
  _id: string;
  slug: string;
  name: string;
  proteinSource: string;
  tagline: string;
  description: string;
  imageUrl: string;
  cookingTempC: number;
  kcalPer100g: number;
  pricePer100g: number;
  ingredients: string[];
  guaranteedAnalysis: {
    proteinMin: number;
    fatMin: number;
    fiberMax: number;
    moistureMax: number;
  };
  allergens: string[];
  dietaryTags: string[];
  lifeStages: string[];
}

export interface BreedInfo {
  name: string;
  sizeClass: BreedSize;
  metabolicFactor: number;
  typicalWeightLbs: number;
}

export interface PortionConfigInput {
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

export interface BoxDraftItem {
  id: string;
  config: PortionConfigInput;
  calculation: PortionCalculationResult;
}

export interface DogProfile {
  _id: string;
  userId: string;
  name: string;
  breed: string;
  weight: number;
  weightUnit: WeightUnit;
  ageStage: AgeStage;
  activityLevel: ActivityLevel;
  bodyCondition: BodyCondition;
  neutered: boolean;
  sensitivities: string[];
  dailyCalories: number;
  dailyGrams: number;
  createdAt: string;
}

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
}

export interface Subscription {
  _id: string;
  userId: string;
  dogId: string;
  dogName: string;
  breed: string;
  weightLbs: number;
  planType: PlanType;
  cadence: Cadence;
  recipeSlugs: string[];
  dailyCalories: number;
  dailyGrams: number;
  boxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  status: 'active' | 'paused' | 'cancelled';
  nextDeliveryDate: string;
  skippedDates: string[];
  shippingAddress: ShippingAddress;
  createdAt: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  userId: string;
  subscriptionId?: string;
  dogName: string;
  breed: string;
  planType: PlanType;
  cadence: Cadence;
  recipeNames: string[];
  dailyGrams: number;
  pouchesCount: number;
  boxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  status: 'confirmed' | 'kitchen_prep' | 'chilled_transit' | 'delivered';
  shippingAddress: ShippingAddress;
  createdAt: string;
}

export interface AdminAuthStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
}

export interface AdminMetrics {
  totalCustomers: number;
  totalDogs: number;
  activeSubscriptions: number;
  pausedSubscriptions: number;
  totalSubscriptions: number;
  monthlyRecurringRevenue: number;
  totalOrderRevenue: number;
  dailyCookedGrams: number;
  dailyPouches: number;
  pendingOrdersCount: number;
  totalOrders: number;
}

export interface KitchenBatchItem {
  slug: string;
  name: string;
  proteinSource: string;
  dailyGrams: number;
  weeklyKg: number;
  activeDogsCount: number;
}

export interface AdminOverviewResponse {
  metrics: AdminMetrics;
  kitchenBatch: KitchenBatchItem[];
  orders: Order[];
  subscriptions: Subscription[];
  recipes: Recipe[];
  customers: User[];
  dogs: DogProfile[];
}
