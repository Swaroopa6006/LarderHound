import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Calendar, LogOut, Pause, Play, RefreshCw, SkipForward, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { Cadence, DogProfile, Order, Recipe, Subscription } from '../types/index.ts';

interface SubscriptionPortalProps {
  recipes: Recipe[];
  onBackToStorefront: () => void;
  onLoadDogIntoPlanner: (dog: DogProfile) => void;
}

export function SubscriptionPortal({
  recipes,
  onBackToStorefront,
  onLoadDogIntoPlanner,
}: SubscriptionPortalProps) {
  const { user, logout } = useAuth();
  const [dogs, setDogs] = useState<DogProfile[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busySubId, setBusySubId] = useState<string | null>(null);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editCadence, setEditCadence] = useState<Cadence>('biweekly');
  const [editRecipes, setEditRecipes] = useState<string[]>([]);

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dogsList, subsList, ordersList] = await Promise.all([
        api.listDogs(),
        api.listSubscriptions(),
        api.listOrders(),
      ]);
      setDogs(dogsList);
      setSubscriptions(subsList);
      setOrders(ordersList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load account records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleSubAction = async (
    subId: string,
    action: 'pause' | 'resume' | 'cancel' | 'skip_next'
  ) => {
    setBusySubId(subId);
    setError(null);
    try {
      const updated = await api.updateSubscription(subId, { action });
      setSubscriptions((prev) => prev.map((s) => (s._id === subId ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update subscription.');
    } finally {
      setBusySubId(null);
    }
  };

  const openSwapEditor = (sub: Subscription) => {
    setEditingSubId(sub._id);
    setEditCadence(sub.cadence);
    setEditRecipes(sub.recipeSlugs);
  };

  const savePlanEdit = async (subId: string) => {
    if (editRecipes.length === 0) return;
    setBusySubId(subId);
    setError(null);
    try {
      const updated = await api.updateSubscription(subId, {
        action: 'update_plan',
        cadence: editCadence,
        recipeSlugs: editRecipes,
      });
      setSubscriptions((prev) => prev.map((s) => (s._id === subId ? updated : s)));
      setEditingSubId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save plan changes.');
    } finally {
      setBusySubId(null);
    }
  };

  const handleDeleteDog = async (dogId: string) => {
    try {
      await api.deleteDog(dogId);
      setDogs((prev) => prev.filter((d) => d._id !== dogId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove dog profile.');
    }
  };

  const recipeNameBySlug = (slug: string) =>
    recipes.find((r) => r.slug === slug)?.name || slug;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-14">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6DF] pb-6 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4D3E] hover:underline underline-offset-4 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Kitchen &amp; Portion Builder</span>
          </button>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#141A16]">
            {user?.name}&apos;s Member Portal
          </h1>
          <p className="mt-1 text-sm text-[#525C54]">{user?.email}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            onBackToStorefront();
          }}
          className="inline-flex h-10 items-center gap-2 self-start rounded-lg border border-[#D5DBD1] bg-white px-4 text-xs font-semibold text-[#141A16] hover:bg-[#F1F3EF] transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-56 animate-pulse rounded-xl border border-[#E2E6DF] bg-white" />
          <div className="h-56 animate-pulse rounded-xl border border-[#E2E6DF] bg-white" />
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {/* Active & Paused Subscriptions */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#141A16]">
              Subscriptions
            </h2>
            {subscriptions.length === 0 ? (
              <div className="mt-4 rounded-xl border border-[#E2E6DF] bg-white p-8 text-center">
                <p className="text-sm text-[#525C54]">
                  You do not have any meal subscriptions yet. Build a tailored box in the Portion
                  Builder to begin.
                </p>
                <button
                  type="button"
                  onClick={onBackToStorefront}
                  className="mt-4 h-10 rounded-lg bg-[#1B4D3E] px-5 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
                >
                  Open Portion Builder
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {subscriptions.map((sub) => {
                  const isBusy = busySubId === sub._id;
                  const isEditing = editingSubId === sub._id;

                  return (
                    <div
                      key={sub._id}
                      className="rounded-xl border border-[#E2E6DF] bg-white p-6"
                    >
                      <div className="flex items-start justify-between gap-4 border-b border-[#E2E6DF] pb-4">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-[#525C54]">
                            {sub.planType === 'full' ? '100% Fresh Plan' : '50% Fresh Topper'} ·{' '}
                            <span className="capitalize">{sub.cadence}</span>
                          </p>
                          <h3 className="mt-1 font-display text-xl font-semibold text-[#141A16]">
                            {sub.dogName} ({sub.breed})
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-semibold uppercase tracking-wide ${
                            sub.status === 'active'
                              ? 'text-[#1B4D3E]'
                              : sub.status === 'paused'
                                ? 'text-amber-700'
                                : 'text-[#525C54]'
                          }`}
                        >
                          Status: {sub.status}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-xs text-[#525C54]">Daily Portion</p>
                          <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#141A16]">
                            {sub.dailyGrams}g / day
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#525C54]">Box Total</p>
                          <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#141A16]">
                            ${sub.totalPrice.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#525C54]">Next Dispatch</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums text-[#141A16]">
                            <Calendar className="h-3.5 w-3.5 text-[#525C54]" aria-hidden="true" />
                            <span>{sub.nextDeliveryDate}</span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-[#E2E6DF] pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                          Recipes in Rotation
                        </p>
                        <p className="mt-1 text-sm text-[#141A16]">
                          {sub.recipeSlugs.map(recipeNameBySlug).join(' · ')}
                        </p>
                      </div>

                      {isEditing ? (
                        <div className="mt-4 space-y-4 rounded-lg border border-[#E2E6DF] bg-[#F9FAF8] p-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                              Update Cadence
                            </p>
                            <div className="mt-2 grid grid-cols-3 gap-2">
                              {(['weekly', 'biweekly', 'monthly'] as Cadence[]).map((cad) => (
                                <button
                                  key={cad}
                                  type="button"
                                  onClick={() => setEditCadence(cad)}
                                  className={`h-9 rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                                    editCadence === cad
                                      ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                                      : 'border-[#D5DBD1] bg-white text-[#525C54]'
                                  }`}
                                >
                                  {cad}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#525C54]">
                              Swap Recipes (1–3)
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {recipes.map((r) => {
                                const checked = editRecipes.includes(r.slug);
                                return (
                                  <label
                                    key={r.slug}
                                    className="flex items-center gap-2 text-sm text-[#141A16] cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        if (checked && editRecipes.length === 1) return;
                                        setEditRecipes((prev) =>
                                          checked
                                            ? prev.filter((s) => s !== r.slug)
                                            : prev.length >= 3
                                              ? [...prev.slice(1), r.slug]
                                              : [...prev, r.slug]
                                        );
                                      }}
                                      className="accent-[#1B4D3E]"
                                    />
                                    <span>{r.name}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => savePlanEdit(sub._id)}
                              className="h-9 rounded-lg bg-[#1B4D3E] px-4 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSubId(null)}
                              className="h-9 rounded-lg border border-[#D5DBD1] bg-white px-4 text-xs font-medium text-[#525C54] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        sub.status !== 'cancelled' && (
                          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E2E6DF] pt-4">
                            {sub.status === 'active' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSubAction(sub._id, 'pause')}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D5DBD1] bg-white px-3 text-xs font-medium text-[#141A16] hover:bg-[#F1F3EF] cursor-pointer"
                              >
                                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Pause</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSubAction(sub._id, 'resume')}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1B4D3E] px-3 text-xs font-semibold text-white hover:bg-[#153D31] cursor-pointer"
                              >
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Resume</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy || sub.status !== 'active'}
                              onClick={() => handleSubAction(sub._id, 'skip_next')}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D5DBD1] bg-white px-3 text-xs font-medium text-[#141A16] hover:bg-[#F1F3EF] disabled:opacity-50 cursor-pointer"
                            >
                              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Skip Next Box</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openSwapEditor(sub)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D5DBD1] bg-white px-3 text-xs font-medium text-[#141A16] hover:bg-[#F1F3EF] cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Swap Recipes / Cadence</span>
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Saved Dog Profiles */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#141A16]">
              Saved Dog Profiles
            </h2>
            {dogs.length === 0 ? (
              <p className="mt-3 text-sm text-[#525C54]">No saved dogs yet.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {dogs.map((dog) => (
                  <div
                    key={dog._id}
                    className="flex flex-col justify-between rounded-xl border border-[#E2E6DF] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#141A16]">
                            {dog.name}
                          </h3>
                          <p className="text-xs text-[#525C54]">
                            {dog.breed} · {dog.weight} {dog.weightUnit} ·{' '}
                            <span className="capitalize">{dog.ageStage}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${dog.name}`}
                          onClick={() => handleDeleteDog(dog._id)}
                          className="text-[#525C54] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex gap-6 border-t border-[#E2E6DF] pt-3 text-xs">
                        <div>
                          <span className="text-[#525C54]">Target</span>
                          <p className="font-mono font-semibold tabular-nums text-[#141A16]">
                            {dog.dailyCalories} kcal/day
                          </p>
                        </div>
                        <div>
                          <span className="text-[#525C54]">Portion</span>
                          <p className="font-mono font-semibold tabular-nums text-[#141A16]">
                            {dog.dailyGrams}g / day
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onLoadDogIntoPlanner(dog)}
                      className="mt-4 h-9 w-full rounded-lg border border-[#D5DBD1] bg-[#F9FAF8] text-xs font-semibold text-[#141A16] hover:border-[#1B4D3E] hover:text-[#1B4D3E] cursor-pointer"
                    >
                      Recalculate in Planner
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Order Receipts */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#141A16]">
              Order History
            </h2>
            {orders.length === 0 ? (
              <p className="mt-3 text-sm text-[#525C54]">No orders placed yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E6DF] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2E6DF] bg-[#F9FAF8] text-xs uppercase tracking-wide text-[#525C54]">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Order</th>
                      <th className="px-5 py-3.5 font-semibold">Dog &amp; Plan</th>
                      <th className="px-5 py-3.5 font-semibold">Pouches</th>
                      <th className="px-5 py-3.5 font-semibold">Status</th>
                      <th className="px-5 py-3.5 text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6DF]">
                    {orders.map((ord) => (
                      <tr key={ord._id}>
                        <td className="px-5 py-4 font-mono text-xs font-semibold tabular-nums text-[#141A16]">
                          #{ord.orderNumber}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#141A16]">
                            {ord.dogName} ({ord.breed})
                          </p>
                          <p className="text-xs text-[#525C54]">
                            {ord.recipeNames.join(', ')}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs tabular-nums text-[#525C54]">
                          {ord.pouchesCount} × {Math.round(ord.dailyGrams / 2)}g
                        </td>
                        <td className="px-5 py-4 text-xs font-medium capitalize text-[#1B4D3E]">
                          {ord.status.replace('_', ' ')}
                        </td>
                        <td className="px-5 py-4 text-right font-mono font-semibold tabular-nums text-[#141A16]">
                          ${ord.totalPrice.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
