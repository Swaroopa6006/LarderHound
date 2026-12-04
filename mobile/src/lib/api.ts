import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type {
  AdminAuthStatus,
  AdminOverviewResponse,
  DogProfile,
  Order,
  PortionCalculationResult,
  PortionConfigInput,
  Recipe,
  ShippingAddress,
  Subscription,
  User,
} from '../types';

const DEFAULT_API_BASE = 'https://larder-and-hound-api-znhi.onrender.com';
const DEFAULT_ASSET_BASE = 'https://larder-hound.vercel.app';

const rawApiBase = (process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE)
  .trim()
  .replace(/\/+$/, '');
export const API_BASE = /^https?:\/\/.+/.test(rawApiBase) ? rawApiBase : DEFAULT_API_BASE;

const rawAssetBase = (process.env.EXPO_PUBLIC_ASSET_BASE_URL || DEFAULT_ASSET_BASE)
  .trim()
  .replace(/\/+$/, '');
const ASSET_BASE = /^https?:\/\/.+/.test(rawAssetBase) ? rawAssetBase : DEFAULT_ASSET_BASE;

const TOKEN_KEY = 'larder_hound_auth_token';
const ONBOARDING_KEY = 'larder_hound_onboarding_seen';
let memoryToken: string | null = null;
let memoryOnboardingSeen = false;

export async function hasSeenOnboarding(): Promise<boolean> {
  if (memoryOnboardingSeen) return true;
  if (Platform.OS === 'web') return memoryOnboardingSeen;
  try {
    const val = await SecureStore.getItemAsync(ONBOARDING_KEY);
    memoryOnboardingSeen = val === '1';
    return memoryOnboardingSeen;
  } catch {
    return memoryOnboardingSeen;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  memoryOnboardingSeen = true;
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(ONBOARDING_KEY, '1');
  } catch {
    // Non-fatal fallback
  }
}

export function resolveRecipeImageUrl(imageUrl: string): string {
  const trimmed = (imageUrl || '').trim();
  if (trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${ASSET_BASE}${trimmed}`;
  }
  return `${ASSET_BASE}/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg`;
}

export async function saveAuthToken(token: string | null): Promise<void> {
  memoryToken = token;
  if (Platform.OS === 'web') {
    return;
  }
  try {
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // Fallback to memory token if secure storage is unavailable
  }
}

export async function loadStoredAuthToken(): Promise<string | null> {
  if (memoryToken) return memoryToken;
  if (Platform.OS === 'web') return null;
  try {
    const stored = await SecureStore.getItemAsync(TOKEN_KEY);
    memoryToken = stored;
    return stored;
  } catch {
    return null;
  }
}

async function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryConfig?: { retries?: number }
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const maxRetries =
    retryConfig?.retries ?? ((options.method || 'GET').toUpperCase() === 'GET' ? 2 : 0);
  let response: Response | null = null;
  let lastNetworkError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      });
      lastNetworkError = null;
      break;
    } catch (err) {
      lastNetworkError = err;
      if (attempt < maxRetries) {
        await waitMs(1500 * (attempt + 1));
      }
    }
  }

  if (!response) {
    const rawMsg = lastNetworkError instanceof Error ? lastNetworkError.message : '';
    if (!rawMsg || /failed to fetch|network request failed|load failed/i.test(rawMsg)) {
      throw new Error(
        'Unable to reach the kitchen API server. If the server was waking up, please retry in a moment.'
      );
    }
    throw new Error(rawMsg);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`);
    }
    throw new Error('Unexpected non-JSON response from API server.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid API response format.');
  }
  return data as T;
}

export const api = {
  async health(): Promise<{ ok: boolean; database: string }> {
    return apiFetch<{ ok: boolean; database: string }>('/api/health');
  },

  async listRecipes(): Promise<Recipe[]> {
    const res = await apiFetch<{ recipes?: Recipe[] }>('/api/recipes', {}, { retries: 2 });
    return Array.isArray(res.recipes) ? res.recipes : [];
  },

  async calculatePortion(input: PortionConfigInput): Promise<PortionCalculationResult> {
    const res = await apiFetch<{ calculation?: PortionCalculationResult }>(
      '/api/plans/calculate',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      { retries: 2 }
    );
    if (!res.calculation) {
      throw new Error('Portion calculation unavailable.');
    }
    return res.calculation;
  },

  async register(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: User }> {
    return apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: User }> {
    return apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMe(): Promise<User> {
    const res = await apiFetch<{ user: User }>('/api/auth/me');
    return res.user;
  },

  async listDogs(): Promise<DogProfile[]> {
    const res = await apiFetch<{ dogs?: DogProfile[] }>('/api/dogs');
    return Array.isArray(res.dogs) ? res.dogs : [];
  },

  async deleteDog(id: string): Promise<void> {
    await apiFetch(`/api/dogs/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async listSubscriptions(): Promise<Subscription[]> {
    const res = await apiFetch<{ subscriptions?: Subscription[] }>('/api/subscriptions');
    return Array.isArray(res.subscriptions) ? res.subscriptions : [];
  },

  async createSubscription(payload: {
    config: PortionConfigInput;
    shippingAddress: ShippingAddress;
  }): Promise<{ subscription: Subscription; dog: DogProfile; order: Order }> {
    return apiFetch<{ subscription: Subscription; dog: DogProfile; order: Order }>(
      '/api/subscriptions',
      {
        method: 'POST',
        body: JSON.stringify({
          dogName: payload.config.dogName,
          breed: payload.config.breed,
          weight: payload.config.weight,
          weightUnit: payload.config.weightUnit,
          ageStage: payload.config.ageStage,
          activityLevel: payload.config.activityLevel,
          bodyCondition: payload.config.bodyCondition,
          neutered: payload.config.neutered,
          sensitivities: payload.config.sensitivities,
          planType: payload.config.planType,
          cadence: payload.config.cadence,
          recipeSlugs: payload.config.selectedRecipeSlugs,
          shippingAddress: payload.shippingAddress,
        }),
      }
    );
  },

  async updateSubscription(
    id: string,
    payload: {
      action: 'pause' | 'resume' | 'cancel' | 'skip_next' | 'update_plan';
      cadence?: 'weekly' | 'biweekly' | 'monthly';
      planType?: 'full' | 'topper';
      recipeSlugs?: string[];
    }
  ): Promise<Subscription> {
    const res = await apiFetch<{ subscription: Subscription }>(
      `/api/subscriptions/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.subscription;
  },

  async listOrders(): Promise<Order[]> {
    const res = await apiFetch<{ orders?: Order[] }>('/api/orders');
    return Array.isArray(res.orders) ? res.orders : [];
  },

  async adminGetAuthStatus(): Promise<AdminAuthStatus> {
    return apiFetch<AdminAuthStatus>('/api/admin/auth/status');
  },

  async adminClaimPasscode(password: string): Promise<{ token: string; user: User }> {
    return apiFetch<{ token: string; user: User }>('/api/admin/auth/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  async adminLogin(passcode: string): Promise<{ token: string; user: User }> {
    return apiFetch<{ token: string; user: User }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
  },

  async adminGetOverview(): Promise<AdminOverviewResponse> {
    return apiFetch<AdminOverviewResponse>('/api/admin/overview');
  },

  async adminUpdateOrderStatus(id: string, status: Order['status']): Promise<Order> {
    const res = await apiFetch<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    return res.order;
  },

  async adminUpdateSubscription(
    id: string,
    payload: { status?: Subscription['status']; nextDeliveryDate?: string }
  ): Promise<Subscription> {
    const res = await apiFetch<{ subscription: Subscription }>(
      `/api/admin/subscriptions/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.subscription;
  },

  async adminCreateRecipe(payload: Omit<Recipe, '_id' | 'slug'>): Promise<Recipe> {
    const res = await apiFetch<{ recipe: Recipe }>('/api/admin/recipes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.recipe;
  },

  async adminUpdateRecipe(
    id: string,
    payload: Partial<
      Pick<Recipe, 'name' | 'tagline' | 'cookingTempC' | 'kcalPer100g' | 'pricePer100g' | 'dietaryTags'>
    >
  ): Promise<Recipe> {
    const res = await apiFetch<{ recipe: Recipe }>(
      `/api/admin/recipes/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.recipe;
  },
};
