import mongoose, { Schema } from 'mongoose';

export interface UserEntity {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'member' | 'admin';
  createdAt: string;
}

export interface RecipeEntity {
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

export interface DogProfileEntity {
  _id: string;
  userId: string;
  name: string;
  breed: string;
  weight: number;
  weightUnit: 'lbs' | 'kg';
  ageStage: 'puppy' | 'adult' | 'senior';
  activityLevel: 'low' | 'moderate' | 'active' | 'working';
  bodyCondition: 'underweight' | 'ideal' | 'overweight';
  neutered: boolean;
  sensitivities: string[];
  dailyCalories: number;
  dailyGrams: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionEntity {
  _id: string;
  userId: string;
  dogId: string;
  dogName: string;
  breed: string;
  weightLbs: number;
  planType: 'full' | 'topper';
  cadence: 'weekly' | 'biweekly' | 'monthly';
  recipeSlugs: string[];
  dailyCalories: number;
  dailyGrams: number;
  boxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  status: 'active' | 'paused' | 'cancelled';
  nextDeliveryDate: string;
  skippedDates: string[];
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    phone: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface OrderEntity {
  _id: string;
  orderNumber: string;
  userId: string;
  subscriptionId?: string;
  dogName: string;
  breed: string;
  planType: 'full' | 'topper';
  cadence: 'weekly' | 'biweekly' | 'monthly';
  recipeNames: string[];
  dailyGrams: number;
  pouchesCount: number;
  boxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  status: 'confirmed' | 'kitchen_prep' | 'chilled_transit' | 'delivered';
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    phone: string;
  };
  createdAt: string;
}

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['member', 'admin'], default: 'member' },
  },
  { timestamps: true }
);

const RecipeSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  proteinSource: { type: String, required: true },
  tagline: { type: String, required: true },
  description: { type: String, required: true },
  imageUrl: { type: String, required: true },
  cookingTempC: { type: Number, required: true },
  kcalPer100g: { type: Number, required: true },
  pricePer100g: { type: Number, required: true },
  ingredients: [{ type: String }],
  guaranteedAnalysis: {
    proteinMin: Number,
    fatMin: Number,
    fiberMax: Number,
    moistureMax: Number,
  },
  allergens: [{ type: String }],
  dietaryTags: [{ type: String }],
  lifeStages: [{ type: String }],
});

const DogProfileSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    breed: { type: String, required: true },
    weight: { type: Number, required: true },
    weightUnit: { type: String, enum: ['lbs', 'kg'], default: 'lbs' },
    ageStage: { type: String, enum: ['puppy', 'adult', 'senior'], default: 'adult' },
    activityLevel: { type: String, enum: ['low', 'moderate', 'active', 'working'], default: 'moderate' },
    bodyCondition: { type: String, enum: ['underweight', 'ideal', 'overweight'], default: 'ideal' },
    neutered: { type: Boolean, default: true },
    sensitivities: [{ type: String }],
    dailyCalories: { type: Number, required: true },
    dailyGrams: { type: Number, required: true },
  },
  { timestamps: true }
);

const SubscriptionSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    dogId: { type: String, required: true },
    dogName: { type: String, required: true },
    breed: { type: String, required: true },
    weightLbs: { type: Number, required: true },
    planType: { type: String, enum: ['full', 'topper'], default: 'full' },
    cadence: { type: String, enum: ['weekly', 'biweekly', 'monthly'], default: 'biweekly' },
    recipeSlugs: [{ type: String }],
    dailyCalories: { type: Number, required: true },
    dailyGrams: { type: Number, required: true },
    boxPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ['active', 'paused', 'cancelled'], default: 'active' },
    nextDeliveryDate: { type: String, required: true },
    skippedDates: [{ type: String }],
    shippingAddress: {
      fullName: String,
      street: String,
      city: String,
      state: String,
      postalCode: String,
      phone: String,
    },
  },
  { timestamps: true }
);

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    subscriptionId: { type: String },
    dogName: { type: String, required: true },
    breed: { type: String, required: true },
    planType: { type: String, enum: ['full', 'topper'], required: true },
    cadence: { type: String, enum: ['weekly', 'biweekly', 'monthly'], required: true },
    recipeNames: [{ type: String }],
    dailyGrams: { type: Number, required: true },
    pouchesCount: { type: Number, required: true },
    boxPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    status: {
      type: String,
      enum: ['confirmed', 'kitchen_prep', 'chilled_transit', 'delivered'],
      default: 'confirmed',
    },
    shippingAddress: {
      fullName: String,
      street: String,
      city: String,
      state: String,
      postalCode: String,
      phone: String,
    },
  },
  { timestamps: true }
);

const AdminConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const RecipeModel = mongoose.models.Recipe || mongoose.model('Recipe', RecipeSchema);
export const DogProfileModel = mongoose.models.DogProfile || mongoose.model('DogProfile', DogProfileSchema);
export const SubscriptionModel = mongoose.models.Subscription || mongoose.model('Subscription', SubscriptionSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', OrderSchema);
export const AdminConfigModel = mongoose.models.AdminConfig || mongoose.model('AdminConfig', AdminConfigSchema);
