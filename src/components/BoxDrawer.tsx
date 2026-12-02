import React, { useState } from 'react';
import { CheckCircle2, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { BoxDraftItem, Order, ShippingAddress } from '../types/index.ts';

interface BoxDrawerProps {
  open: boolean;
  items: BoxDraftItem[];
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onClearItems: () => void;
  onOpenAuth: () => void;
  onOrderConfirmed: (order: Order) => void;
}

export function BoxDrawer({
  open,
  items,
  onClose,
  onRemoveItem,
  onClearItems,
  onOpenAuth,
  onOrderConfirmed,
}: BoxDrawerProps) {
  const { isAuthenticated, user } = useAuth();
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user?.name || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrders, setConfirmedOrders] = useState<Order[]>([]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.calculation.boxPrice, 0);
  const shipping = items.length === 0 ? 0 : subtotal >= 75 ? 0 : 8.5;
  const total = subtotal + shipping;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const createdOrders: Order[] = [];
      for (const item of items) {
        const res = await api.createSubscription({
          config: item.config,
          shippingAddress: {
            ...address,
            fullName: address.fullName.trim() || user?.name || 'Member',
          },
        });
        createdOrders.push(res.order);
        onOrderConfirmed(res.order);
      }
      setConfirmedOrders(createdOrders);
      onClearItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="box-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#141A16]/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E2E6DF] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E6DF] px-6 py-4">
          <div>
            <h2 id="box-drawer-title" className="font-display text-xl font-semibold text-[#141A16]">
              Your Meal Box
            </h2>
            <p className="text-xs text-[#525C54]">
              Insulated chilled delivery · Free shipping on boxes $75+
            </p>
          </div>
          <button
            type="button"
            aria-label="Close meal box drawer"
            onClick={() => {
              setConfirmedOrders([]);
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#525C54] hover:bg-[#F1F3EF] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {confirmedOrders.length > 0 ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#1B4D3E]/25 bg-[#1B4D3E]/5 p-5">
                <div className="flex items-center gap-2 text-[#1B4D3E]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm font-semibold">
                    Order #{confirmedOrders[0].orderNumber} Confirmed — Preparing Kitchen Batch
                  </p>
                </div>
                <p className="mt-2 text-sm text-[#525C54]">
                  Your freshly cooked pouches are scheduled for cold-chain dispatch. You can pause,
                  skip, or swap recipes anytime in your Member Box portal.
                </p>
              </div>

              {confirmedOrders.map((ord) => (
                <div
                  key={ord._id}
                  className="rounded-xl border border-[#E2E6DF] bg-[#F9FAF8] p-4 text-sm"
                >
                  <div className="flex justify-between font-semibold text-[#141A16]">
                    <span>
                      {ord.dogName} ({ord.breed})
                    </span>
                    <span className="font-mono tabular-nums">${ord.totalPrice.toFixed(2)}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#525C54]">
                    {ord.pouchesCount} pouches · {ord.dailyGrams}g/day ·{' '}
                    {ord.recipeNames.join(', ')}
                  </p>
                  <p className="mt-2 text-xs text-[#525C54]">
                    Delivering to {ord.shippingAddress.street}, {ord.shippingAddress.city},{' '}
                    {ord.shippingAddress.state} {ord.shippingAddress.postalCode}
                  </p>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-lg font-medium text-[#141A16]">
                Your meal box is currently empty
              </p>
              <p className="mt-2 text-sm text-[#525C54]">
                Use the Portion Builder to calculate your dog&apos;s exact gram portion and add a
                custom box.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#E2E6DF] bg-[#F9FAF8] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#141A16]">
                          {item.config.dogName}&apos;s{' '}
                          {item.config.planType === 'full' ? '100% Fresh' : '50% Topper'} Box
                        </p>
                        <p className="text-xs text-[#525C54]">
                          {item.config.breed} · {item.calculation.dailyGrams}g/day ·{' '}
                          {item.calculation.cadenceLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#141A16]">
                          ${item.calculation.boxPrice.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.config.dogName}'s box`}
                          onClick={() => onRemoveItem(item.id)}
                          className="text-[#525C54] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-[#525C54]">
                      Recipes: {item.calculation.selectedRecipes.map((r) => r.name).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <form id="checkout-address-form" onSubmit={handleCheckout} className="space-y-4 border-t border-[#E2E6DF] pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#141A16]">
                    Delivery Verification
                  </h3>
                  {!isAuthenticated && (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="text-xs font-semibold text-[#1B4D3E] underline underline-offset-4 cursor-pointer"
                    >
                      Sign in to save subscription
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Recipient Full Name"
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm text-[#141A16] sm:col-span-2 focus:border-[#1B4D3E] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Street Address"
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm text-[#141A16] sm:col-span-2 focus:border-[#1B4D3E] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="State"
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="ZIP"
                      value={address.postalCode}
                      onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                      className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm text-[#141A16] focus:border-[#1B4D3E] focus:outline-none"
                    />
                  </div>
                  <input
                    type="tel"
                    required
                    placeholder="Phone (for cold-chain delivery SMS)"
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    className="h-10 rounded-lg border border-[#D5DBD1] px-3 text-sm text-[#141A16] sm:col-span-2 focus:border-[#1B4D3E] focus:outline-none"
                  />
                </div>
              </form>
            </div>
          )}
        </div>

        {items.length > 0 && confirmedOrders.length === 0 && (
          <div className="border-t border-[#E2E6DF] bg-[#F9FAF8] p-6">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#525C54]">
                <span>Meal Box Subtotal</span>
                <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#525C54]">
                <span>Insulated Cold-Chain Shipping</span>
                <span className="font-mono tabular-nums">
                  {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E2E6DF] pt-2 text-base font-semibold text-[#141A16]">
                <span>Total Due Today</span>
                <span className="font-mono tabular-nums text-[#1B4D3E]">${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-address-form"
              disabled={submitting}
              className="mt-4 h-12 w-full rounded-lg bg-[#1B4D3E] text-sm font-semibold text-white transition-colors hover:bg-[#153D31] disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Confirming Subscription...'
                : isAuthenticated
                  ? 'Start Fresh Subscription'
                  : 'Sign In & Start Subscription'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
