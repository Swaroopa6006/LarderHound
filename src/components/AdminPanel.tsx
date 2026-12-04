import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChefHat,
  ClipboardList,
  DollarSign,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type {
  AdminAuthStatus,
  AdminOverviewResponse,
  Order,
  Recipe,
  Subscription,
} from '../types/index.ts';

interface AdminPanelProps {
  onBackToStorefront: () => void;
  onRecipesUpdated: () => void;
}

type AdminTab = 'orders' | 'kitchen' | 'subscriptions' | 'recipes';

const ORDER_STATUS_META: Record<Order['status'], { label: string; style: string }> = {
  confirmed: { label: 'Confirmed', style: 'bg-[#F1F3EF] text-[#141A16]' },
  kitchen_prep: { label: 'Kitchen Prep', style: 'bg-amber-50 text-amber-800 border border-amber-200' },
  chilled_transit: { label: 'Chilled Transit', style: 'bg-[#1B4D3E]/10 text-[#1B4D3E]' },
  delivered: { label: 'Delivered', style: 'bg-emerald-50 text-emerald-800 border border-emerald-200' },
};

const SUB_STATUS_META: Record<Subscription['status'], { label: string; style: string }> = {
  active: { label: 'Active', style: 'bg-[#1B4D3E]/10 text-[#1B4D3E]' },
  paused: { label: 'Paused', style: 'bg-amber-50 text-amber-800 border border-amber-200' },
  cancelled: { label: 'Cancelled', style: 'bg-red-50 text-red-700 border border-red-200' },
};

export function AdminPanel({ onBackToStorefront, onRecipesUpdated }: AdminPanelProps) {
  const { isAdmin, claimAdmin, loginAdmin, logout } = useAuth();

  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | Order['status']>('all');
  const [subSearch, setSubSearch] = useState('');

  // Recipe editing / creation
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editKcal, setEditKcal] = useState('');
  const [editTemp, setEditTemp] = useState('');
  const [editTagline, setEditTagline] = useState('');

  const [showNewRecipeForm, setShowNewRecipeForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProtein, setNewProtein] = useState('Duck');
  const [newTagline, setNewTagline] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg');
  const [newTemp, setNewTemp] = useState('82');
  const [newKcal, setNewKcal] = useState('145');
  const [newPrice, setNewPrice] = useState('1.32');
  const [newIngredients, setNewIngredients] = useState('USDA Pasture-Raised Duck Breast, Roasted Butternut Squash, Organic Spinach, Flaxseed Oil, Canine Mineral Premix');
  const [newTags, setNewTags] = useState('Novel Protein, Chicken-Free, Grain-Free');
  const [newAllergens, setNewAllergens] = useState('duck');

  const checkStatus = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const status = await api.adminGetAuthStatus();
      setAuthStatus(status);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to check admin status.');
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setPanelError(null);
    try {
      const data = await api.adminGetOverview();
      setOverview(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load admin operations data.';
      if (/session expired|authentication required|admin privileges/i.test(message)) {
        setAuthError(message);
        logout();
        return;
      }
      setPanelError(message);
    } finally {
      setLoadingOverview(false);
    }
  }, [logout]);

  useEffect(() => {
    if (!isAdmin) {
      void checkStatus();
    } else {
      setCheckingAuth(false);
      void loadOverview();
    }
  }, [isAdmin, checkStatus, loadOverview]);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authStatus?.mode === 'unclaimed') {
      if (passcode.length < 8) {
        setAuthError('Please choose an admin passcode of at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      if (authStatus?.mode === 'unclaimed') {
        await claimAdmin(passcode);
      } else {
        await loginAdmin(passcode);
      }
      setPasscode('');
      setConfirmPasscode('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
      await checkStatus();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: Order['status']) => {
    setBusyId(orderId);
    setPanelError(null);
    setPanelNotice(null);
    try {
      const updated = await api.adminUpdateOrderStatus(orderId, status);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              orders: prev.orders.map((o) => (o._id === updated._id ? updated : o)),
              metrics: {
                ...prev.metrics,
                pendingOrdersCount: prev.orders
                  .map((o) => (o._id === updated._id ? updated : o))
                  .filter((o) => o.status === 'confirmed' || o.status === 'kitchen_prep').length,
              },
            }
          : prev
      );
      setPanelNotice(`Order ${updated.orderNumber} updated to ${ORDER_STATUS_META[status].label}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubscriptionStatusChange = async (
    subId: string,
    status: Subscription['status']
  ) => {
    setBusyId(subId);
    setPanelError(null);
    setPanelNotice(null);
    try {
      await api.adminUpdateSubscription(subId, { status });
      await loadOverview();
      setPanelNotice(`Subscription marked as ${status}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update subscription.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeliveryDateChange = async (subId: string, nextDeliveryDate: string) => {
    setBusyId(subId);
    setPanelError(null);
    setPanelNotice(null);
    try {
      await api.adminUpdateSubscription(subId, { nextDeliveryDate });
      await loadOverview();
      setPanelNotice(`Next delivery rescheduled to ${nextDeliveryDate}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update delivery date.');
    } finally {
      setBusyId(null);
    }
  };

  const startEditingRecipe = (recipe: Recipe) => {
    setEditingRecipeId(recipe._id);
    setEditPrice(String(recipe.pricePer100g));
    setEditKcal(String(recipe.kcalPer100g));
    setEditTemp(String(recipe.cookingTempC));
    setEditTagline(recipe.tagline);
  };

  const saveRecipeEdits = async (recipeId: string) => {
    setBusyId(recipeId);
    setPanelError(null);
    setPanelNotice(null);
    try {
      await api.adminUpdateRecipe(recipeId, {
        pricePer100g: Number(editPrice),
        kcalPer100g: Number(editKcal),
        cookingTempC: Number(editTemp),
        tagline: editTagline.trim(),
      });
      setEditingRecipeId(null);
      await loadOverview();
      onRecipesUpdated();
      setPanelNotice('Recipe nutrition & pricing updated across storefront.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update recipe.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('new-recipe');
    setPanelError(null);
    setPanelNotice(null);
    try {
      await api.adminCreateRecipe({
        name: newName.trim(),
        proteinSource: newProtein.trim(),
        tagline: newTagline.trim(),
        description: newDescription.trim(),
        imageUrl: newImageUrl.trim(),
        cookingTempC: Number(newTemp),
        kcalPer100g: Number(newKcal),
        pricePer100g: Number(newPrice),
        ingredients: newIngredients
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        guaranteedAnalysis: {
          proteinMin: 13.0,
          fatMin: 6.5,
          fiberMax: 1.8,
          moistureMax: 71.0,
        },
        allergens: newAllergens
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
        dietaryTags: newTags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        lifeStages: ['Puppy', 'Adult', 'Senior'],
      });
      setShowNewRecipeForm(false);
      setNewName('');
      setNewTagline('');
      setNewDescription('');
      await loadOverview();
      onRecipesUpdated();
      setPanelNotice('New recipe added to the kitchen menu and portion calculator.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to create recipe.');
    } finally {
      setBusyId(null);
    }
  };

  const customerMap = useMemo(() => {
    const map = new Map<string, { name: string; email: string }>();
    for (const c of overview?.customers || []) {
      map.set(c.id, { name: c.name, email: c.email });
    }
    return map;
  }, [overview?.customers]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (overview?.orders || []).filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      const cust = customerMap.get(o.userId);
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.dogName.toLowerCase().includes(q) ||
        o.breed.toLowerCase().includes(q) ||
        o.shippingAddress.fullName.toLowerCase().includes(q) ||
        (cust?.email || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.orders, orderSearch, orderStatusFilter, customerMap]);

  const filteredSubs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return (overview?.subscriptions || []).filter((s) => {
      if (!q) return true;
      const cust = customerMap.get(s.userId);
      return (
        s.dogName.toLowerCase().includes(q) ||
        s.breed.toLowerCase().includes(q) ||
        (cust?.name || '').toLowerCase().includes(q) ||
        (cust?.email || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.subscriptions, subSearch, customerMap]);

  // Admin Gate (Claim or Login)
  if (!isAdmin) {
    return (
      <section className="min-h-[calc(100vh-140px)] bg-[#F9FAF8] py-14">
        <div className="mx-auto max-w-lg px-4 sm:px-6">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525C54] hover:text-[#141A16] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </button>

          <div className="mt-6 rounded-xl border border-[#E2E6DF] bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B4D3E]/10 text-[#1B4D3E]">
                {authStatus?.mode === 'unclaimed' ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#1B4D3E]">
                  Larder &amp; Hound Operations
                </p>
                <h1 className="font-display text-2xl font-semibold text-[#141A16]">
                  {checkingAuth
                    ? 'Checking Admin Access...'
                    : authStatus?.mode === 'unclaimed'
                      ? 'Set Up Kitchen Admin Passcode'
                      : 'Kitchen Admin Sign In'}
                </h1>
              </div>
            </div>

            {!checkingAuth && (
              <>
                <p className="mt-3 text-sm leading-relaxed text-[#525C54]">
                  {authStatus?.mode === 'unclaimed'
                    ? 'No admin passcode is configured yet. Choose an 8+ character passcode below to claim one-time Kitchen Admin access.'
                    : 'Enter the Kitchen Admin passcode to manage orders, daily kitchen prep batches, customer subscriptions, and recipe pricing.'}
                </p>

                {authError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                  >
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAdminAuthSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="admin-passcode-input"
                      className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]"
                    >
                      {authStatus?.mode === 'unclaimed' ? 'Choose Admin Passcode' : 'Admin Passcode'}
                    </label>
                    <input
                      id="admin-passcode-input"
                      type="password"
                      required
                      minLength={authStatus?.mode === 'unclaimed' ? 8 : 1}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder={
                        authStatus?.mode === 'unclaimed'
                          ? 'Minimum 8 characters'
                          : 'Enter kitchen admin passcode'
                      }
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DBD1] px-3.5 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                    />
                  </div>

                  {authStatus?.mode === 'unclaimed' && (
                    <div>
                      <label
                        htmlFor="admin-passcode-confirm"
                        className="block text-xs font-semibold uppercase tracking-wide text-[#525C54]"
                      >
                        Confirm Admin Passcode
                      </label>
                      <input
                        id="admin-passcode-confirm"
                        type="password"
                        required
                        minLength={8}
                        value={confirmPasscode}
                        onChange={(e) => setConfirmPasscode(e.target.value)}
                        placeholder="Re-enter passcode"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DBD1] px-3.5 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="h-11 w-full rounded-lg bg-[#1B4D3E] text-sm font-semibold text-white transition-colors hover:bg-[#153D31] disabled:opacity-60 cursor-pointer"
                  >
                    {authSubmitting
                      ? 'Verifying...'
                      : authStatus?.mode === 'unclaimed'
                        ? 'Claim Admin Access & Open Console'
                        : 'Unlock Admin Console'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  const metrics = overview?.metrics;

  return (
    <section className="min-h-[calc(100vh-140px)] bg-[#F9FAF8] py-10 lg:py-14">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Top Console Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6DF] pb-6 sm:flex-row sm:items-end">
          <div>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525C54] hover:text-[#141A16] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Storefront</span>
            </button>
            <p className="mt-3 text-xs font-medium uppercase tracking-wider text-[#1B4D3E]">
              Kitchen &amp; Operations Console
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#141A16]">
              Larder &amp; Hound Admin
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loadingOverview}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D5DBD1] bg-white px-3.5 text-xs font-semibold text-[#141A16] hover:border-[#1B4D3E] transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                onBackToStorefront();
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D5DBD1] bg-white px-3.5 text-xs font-semibold text-[#525C54] hover:border-red-300 hover:text-red-700 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {panelNotice && (
          <div className="mt-5 rounded-lg border border-[#1B4D3E]/30 bg-[#1B4D3E]/5 px-4 py-3 text-sm text-[#1B4D3E]">
            {panelNotice}
          </div>
        )}
        {panelError && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {panelError}
          </div>
        )}

        {/* KPI Cards */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E2E6DF] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#525C54]">
              <span>28-Day Recurring Run Rate</span>
              <DollarSign className="h-4 w-4 text-[#1B4D3E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#141A16]">
              ${(metrics?.monthlyRecurringRevenue ?? 0).toFixed(2)}
            </p>
            <p className="mt-1 text-xs text-[#525C54]">
              Total order volume: ${(metrics?.totalOrderRevenue ?? 0).toFixed(2)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E6DF] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#525C54]">
              <span>Active Subscriptions</span>
              <Users className="h-4 w-4 text-[#1B4D3E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#141A16]">
              {metrics?.activeSubscriptions ?? 0}
              <span className="ml-1.5 text-sm font-normal text-[#525C54]">
                / {metrics?.totalSubscriptions ?? 0} total
              </span>
            </p>
            <p className="mt-1 text-xs text-[#525C54]">
              {metrics?.totalCustomers ?? 0} members · {metrics?.totalDogs ?? 0} dog profiles
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E6DF] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#525C54]">
              <span>Daily Kitchen Output</span>
              <ChefHat className="h-4 w-4 text-[#1B4D3E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#141A16]">
              {((metrics?.dailyCookedGrams ?? 0) / 1000).toFixed(2)} kg
              <span className="ml-1 text-sm font-normal text-[#525C54]">/ day</span>
            </p>
            <p className="mt-1 text-xs text-[#525C54]">
              {metrics?.dailyPouches ?? 0} AM/PM pouches sealed daily
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E6DF] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#525C54]">
              <span>Orders Awaiting Dispatch</span>
              <Package className="h-4 w-4 text-[#1B4D3E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#141A16]">
              {metrics?.pendingOrdersCount ?? 0}
              <span className="ml-1.5 text-sm font-normal text-[#525C54]">
                / {metrics?.totalOrders ?? 0} orders
              </span>
            </p>
            <p className="mt-1 text-xs text-[#525C54]">
              {metrics?.pausedSubscriptions ?? 0} paused plans on hold
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="mt-7 inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EDE6] p-1"
        >
          {(
            [
              { id: 'orders', label: 'Orders & Fulfillment', icon: Package },
              { id: 'kitchen', label: 'Kitchen Batch Prep', icon: ChefHat },
              { id: 'subscriptions', label: 'Subscriptions & Customers', icon: ClipboardList },
              { id: 'recipes', label: 'Recipes & Pricing', icon: Utensils },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#141A16] shadow-xs'
                    : 'text-[#525C54] hover:text-[#141A16]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {loadingOverview && !overview ? (
          <div className="mt-6 h-64 animate-pulse rounded-xl border border-[#E2E6DF] bg-white" />
        ) : activeTab === 'orders' ? (
          <div className="mt-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525C54]" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, dog, or recipient..."
                  className="h-10 w-full rounded-lg border border-[#D5DBD1] bg-white pl-9 pr-3 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'confirmed', 'kitchen_prep', 'chilled_transit', 'delivered'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-[#1B4D3E] text-white'
                          : 'border border-[#D5DBD1] bg-white text-[#525C54] hover:text-[#141A16]'
                      }`}
                    >
                      {st === 'all' ? 'All Orders' : ORDER_STATUS_META[st].label}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-[#E2E6DF] bg-white p-8 text-center text-sm text-[#525C54]">
                No orders match the current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const cust = customerMap.get(order.userId);
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <div
                      key={order._id}
                      className="rounded-xl border border-[#E2E6DF] bg-white p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-sm font-semibold text-[#141A16]">
                              {order.orderNumber}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${meta.style}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-xs text-[#525C54]">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold text-[#141A16]">
                            {order.dogName} ({order.breed}) ·{' '}
                            <span className="font-normal text-[#525C54]">
                              {order.pouchesCount} pouches ({order.dailyGrams}g/day ·{' '}
                              {order.planType === 'full' ? '100% Full' : '50% Topper'})
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-[#525C54]">
                            Recipes: {order.recipeNames.join(', ')}
                          </p>
                          <p className="mt-1 text-xs text-[#525C54]">
                            Ship to: {order.shippingAddress.fullName} ({cust?.email || 'Member'}) —{' '}
                            {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
                            {order.shippingAddress.state} {order.shippingAddress.postalCode}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-left lg:text-right">
                            <p className="font-mono text-base font-semibold tabular-nums text-[#141A16]">
                              ${order.totalPrice.toFixed(2)}
                            </p>
                            <p className="text-[11px] text-[#525C54] capitalize">
                              {order.cadence} box
                            </p>
                          </div>

                          <label className="sr-only" htmlFor={`order-status-${order._id}`}>
                            Update status for {order.orderNumber}
                          </label>
                          <select
                            id={`order-status-${order._id}`}
                            disabled={busyId === order._id}
                            value={order.status}
                            onChange={(e) =>
                              void handleOrderStatusChange(
                                order._id,
                                e.target.value as Order['status']
                              )
                            }
                            className="h-10 rounded-lg border border-[#D5DBD1] bg-[#F9FAF8] px-3 text-xs font-semibold text-[#141A16] focus:border-[#1B4D3E] focus:outline-none cursor-pointer"
                          >
                            <option value="confirmed">Confirmed</option>
                            <option value="kitchen_prep">Kitchen Prep</option>
                            <option value="chilled_transit">Chilled Transit</option>
                            <option value="delivered">Delivered</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'kitchen' ? (
          <div className="mt-6 rounded-xl border border-[#E2E6DF] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6DF] p-5">
              <h2 className="font-display text-lg font-semibold text-[#141A16]">
                Active Kitchen Steam &amp; Pouching Batch Sheet
              </h2>
              <p className="mt-1 text-xs text-[#525C54]">
                Aggregated across all active subscriptions to guide daily gently cooked prep weights.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E6DF] bg-[#F9FAF8] text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                  <tr>
                    <th className="px-5 py-3.5">Recipe</th>
                    <th className="px-5 py-3.5">Protein</th>
                    <th className="px-5 py-3.5">Active Dogs</th>
                    <th className="px-5 py-3.5">Daily Cooked Qty</th>
                    <th className="px-5 py-3.5">7-Day Batch Projection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6DF]">
                  {(overview?.kitchenBatch || []).map((row) => (
                    <tr key={row.slug} className="hover:bg-[#F9FAF8]">
                      <td className="px-5 py-4 font-semibold text-[#141A16]">{row.name}</td>
                      <td className="px-5 py-4 text-[#525C54]">{row.proteinSource}</td>
                      <td className="px-5 py-4 font-mono tabular-nums text-[#141A16]">
                        {row.activeDogsCount}
                      </td>
                      <td className="px-5 py-4 font-mono font-semibold tabular-nums text-[#1B4D3E]">
                        {row.dailyGrams.toLocaleString()} g/day
                      </td>
                      <td className="px-5 py-4 font-mono tabular-nums text-[#141A16]">
                        {row.weeklyKg.toFixed(2)} kg / week
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'subscriptions' ? (
          <div className="mt-6 space-y-6">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525C54]" />
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search dog, breed, or member..."
                className="h-10 w-full rounded-lg border border-[#D5DBD1] bg-white pl-9 pr-3 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              {filteredSubs.map((sub) => {
                const cust = customerMap.get(sub.userId);
                const meta = SUB_STATUS_META[sub.status];
                return (
                  <div
                    key={sub._id}
                    className="rounded-xl border border-[#E2E6DF] bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-display text-lg font-semibold text-[#141A16]">
                            {sub.dogName}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${meta.style}`}>
                            {meta.label}
                          </span>
                          <span className="text-xs text-[#525C54]">
                            {sub.breed} · {sub.weightLbs} lbs
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#525C54]">
                          Member: {cust?.name || 'Member'} ({cust?.email || sub.userId}) ·{' '}
                          <span className="font-mono">{sub.dailyGrams}g/day</span> ({sub.dailyCalories} kcal)
                        </p>
                        <p className="mt-1 text-xs text-[#525C54]">
                          Recipes: {sub.recipeSlugs.join(', ')} ·{' '}
                          <span className="font-mono font-semibold text-[#141A16]">
                            ${sub.totalPrice.toFixed(2)}
                          </span>{' '}
                          ({sub.cadence})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="text-xs text-[#525C54]">
                          Next Dispatch:
                          <input
                            type="date"
                            disabled={busyId === sub._id}
                            value={sub.nextDeliveryDate}
                            onChange={(e) =>
                              void handleDeliveryDateChange(sub._id, e.target.value)
                            }
                            className="ml-2 h-9 rounded-lg border border-[#D5DBD1] bg-[#F9FAF8] px-2.5 text-xs text-[#141A16]"
                          />
                        </label>

                        {sub.status !== 'active' && (
                          <button
                            type="button"
                            disabled={busyId === sub._id}
                            onClick={() => void handleSubscriptionStatusChange(sub._id, 'active')}
                            className="h-9 rounded-lg bg-[#1B4D3E] px-3 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
                          >
                            Activate
                          </button>
                        )}
                        {sub.status === 'active' && (
                          <button
                            type="button"
                            disabled={busyId === sub._id}
                            onClick={() => void handleSubscriptionStatusChange(sub._id, 'paused')}
                            className="h-9 rounded-lg border border-[#D5DBD1] bg-white px-3 text-xs font-semibold text-[#141A16] hover:border-[#1B4D3E] cursor-pointer"
                          >
                            Pause
                          </button>
                        )}
                        {sub.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={busyId === sub._id}
                            onClick={() => void handleSubscriptionStatusChange(sub._id, 'cancelled')}
                            className="h-9 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Member Accounts Directory */}
            <div className="rounded-xl border border-[#E2E6DF] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6DF] p-5">
                <h3 className="font-display text-base font-semibold text-[#141A16]">
                  Registered Members ({overview?.customers.length || 0}) &amp; Saved Dogs ({overview?.dogs.length || 0})
                </h3>
              </div>
              <div className="divide-y divide-[#E2E6DF]">
                {(overview?.customers || []).map((cust) => {
                  const custDogs = (overview?.dogs || []).filter((d) => d.userId === cust.id);
                  return (
                    <div
                      key={cust.id}
                      className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#141A16]">
                          {cust.name}{' '}
                          <span className="ml-1.5 text-xs font-normal text-[#525C54]">
                            {cust.email}
                          </span>
                        </p>
                        <p className="text-xs text-[#525C54]">
                          Dogs:{' '}
                          {custDogs.length > 0
                            ? custDogs
                                .map((d) => `${d.name} (${d.breed}, ${d.dailyGrams}g/d)`)
                                .join(' · ')
                            : 'No saved dog profiles yet'}
                        </p>
                      </div>
                      <span className="text-xs font-mono text-[#525C54]">
                        Joined {new Date(cust.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#141A16]">
                  Kitchen Menu &amp; Caloric Pricing
                </h2>
                <p className="text-xs text-[#525C54]">
                  Updates here immediately recalculate live storefront portion pricing and catalog items.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewRecipeForm((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-4 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{showNewRecipeForm ? 'Close Form' : 'Add Recipe'}</span>
              </button>
            </div>

            {showNewRecipeForm && (
              <form
                onSubmit={handleCreateRecipe}
                className="rounded-xl border border-[#E2E6DF] bg-white p-6 space-y-4"
              >
                <h3 className="font-display text-base font-semibold text-[#141A16]">
                  Create New Small-Batch Recipe
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Recipe Name (e.g. Pasture Duck & Squash)"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newProtein}
                    onChange={(e) => setNewProtein(e.target.value)}
                    placeholder="Primary Protein (e.g. Duck)"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newTagline}
                    onChange={(e) => setNewTagline(e.target.value)}
                    placeholder="Short tagline"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="number"
                    required
                    min={60}
                    max={100}
                    value={newTemp}
                    onChange={(e) => setNewTemp(e.target.value)}
                    placeholder="Cook Temp °C"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="number"
                    required
                    min={80}
                    max={300}
                    value={newKcal}
                    onChange={(e) => setNewKcal(e.target.value)}
                    placeholder="kcal per 100g"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    min={0.5}
                    max={10}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="Price per 100g ($)"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Full culinary & nutritional description"
                  className="h-10 w-full rounded-lg border border-[#D5DBD1] px-3 text-sm"
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={newIngredients}
                    onChange={(e) => setNewIngredients(e.target.value)}
                    placeholder="Comma-separated ingredients"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="Dietary tags (comma-separated)"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                  <input
                    type="text"
                    value={newAllergens}
                    onChange={(e) => setNewAllergens(e.target.value)}
                    placeholder="Allergens (e.g. duck, grains)"
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Image path (/src/assets/images/... or https://...)"
                  className="h-10 w-full rounded-lg border border-[#D5DBD1] px-3 text-xs font-mono"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewRecipeForm(false)}
                    className="h-10 rounded-lg border border-[#D5DBD1] px-4 text-xs font-semibold text-[#525C54] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyId === 'new-recipe'}
                    className="h-10 rounded-lg bg-[#1B4D3E] px-4 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
                  >
                    {busyId === 'new-recipe' ? 'Saving...' : 'Save Recipe to Menu'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(overview?.recipes || []).map((recipe) => {
                const isEditing = editingRecipeId === recipe._id;
                return (
                  <div
                    key={recipe._id}
                    className="rounded-xl border border-[#E2E6DF] bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-[#1B4D3E]">
                          {recipe.proteinSource} · {recipe.cookingTempC}°C
                        </p>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[#141A16]">
                          {recipe.name}
                        </h3>
                      </div>
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startEditingRecipe(recipe)}
                          className="h-8 rounded-lg border border-[#D5DBD1] px-3 text-xs font-semibold text-[#141A16] hover:border-[#1B4D3E] cursor-pointer"
                        >
                          Edit Pricing
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-4 space-y-3 border-t border-[#E2E6DF] pt-4">
                        <input
                          type="text"
                          value={editTagline}
                          onChange={(e) => setEditTagline(e.target.value)}
                          placeholder="Tagline"
                          className="h-9 w-full rounded-lg border border-[#D5DBD1] px-3 text-xs"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <label className="text-[11px] text-[#525C54]">
                            $/100g
                            <input
                              type="number"
                              step="0.01"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="mt-1 h-9 w-full rounded-lg border border-[#D5DBD1] px-2.5 text-xs font-mono text-[#141A16]"
                            />
                          </label>
                          <label className="text-[11px] text-[#525C54]">
                            kcal/100g
                            <input
                              type="number"
                              value={editKcal}
                              onChange={(e) => setEditKcal(e.target.value)}
                              className="mt-1 h-9 w-full rounded-lg border border-[#D5DBD1] px-2.5 text-xs font-mono text-[#141A16]"
                            />
                          </label>
                          <label className="text-[11px] text-[#525C54]">
                            Temp °C
                            <input
                              type="number"
                              value={editTemp}
                              onChange={(e) => setEditTemp(e.target.value)}
                              className="mt-1 h-9 w-full rounded-lg border border-[#D5DBD1] px-2.5 text-xs font-mono text-[#141A16]"
                            />
                          </label>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingRecipeId(null)}
                            className="h-8 rounded-lg border border-[#D5DBD1] px-3 text-xs font-semibold text-[#525C54] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={busyId === recipe._id}
                            onClick={() => void saveRecipeEdits(recipe._id)}
                            className="h-8 rounded-lg bg-[#1B4D3E] px-3 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <p className="text-xs text-[#525C54]">{recipe.tagline}</p>
                        <div className="mt-4 flex items-center justify-between border-t border-[#E2E6DF] pt-3 text-xs">
                          <span className="font-mono font-semibold text-[#141A16]">
                            ${recipe.pricePer100g.toFixed(2)} / 100g
                          </span>
                          <span className="font-mono text-[#525C54]">
                            {recipe.kcalPer100g} kcal / 100g
                          </span>
                          <span className="text-[#525C54]">
                            {recipe.dietaryTags.slice(0, 2).join(' · ')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
