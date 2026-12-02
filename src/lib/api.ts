import type {
  DogProfile,
  Order,
  PortionCalculationResult,
  PortionConfigInput,
  Recipe,
  ShippingAddress,
  Subscription,
  User,
} from '../types/index.ts';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/.+/.test(rawApiBase) ? rawApiBase : '';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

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
  async listRecipes(): Promise<Recipe[]> {
    const res = await apiFetch<{ recipes?: Recipe[] }>('/api/recipes');
    return Array.isArray(res.recipes) ? res.recipes : [];
  },

  async calculatePortion(input: PortionConfigInput): Promise<PortionCalculationResult> {
    const res = await apiFetch<{ calculation?: PortionCalculationResult }>('/api/plans/calculate', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.calculation) {
      throw new Error('Portion calculation unavailable.');
    }
    return {
      ...res.calculation,
      recommendedSlugs: Array.isArray(res.calculation.recommendedSlugs)
        ? res.calculation.recommendedSlugs
        : [],
      selectedRecipes: Array.isArray(res.calculation.selectedRecipes)
        ? res.calculation.selectedRecipes
        : [],
    };
  },

  async register(payload: { name: string; email: string; password: string }): Promise<{ token: string; user: User }> {
    return apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async login(payload: { email: string; password: string }): Promise<{ token: string; user: User }> {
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

  async createDog(
    payload: Omit<PortionConfigInput, 'planType' | 'cadence' | 'selectedRecipeSlugs' | 'dogName'> & {
      name: string;
    }
  ): Promise<DogProfile> {
    const res = await apiFetch<{ dog: DogProfile }>('/api/dogs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.dog;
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
};
