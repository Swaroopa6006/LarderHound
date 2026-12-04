import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, LogOut, Plus, ShieldCheck, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/lib/api';
import { colors } from '../src/theme/colors';
import type { AdminAuthStatus, AdminOverviewResponse, Order, Recipe, Subscription } from '../src/types';

type AdminTab = 'orders' | 'kitchen' | 'subscriptions' | 'recipes';

const ORDER_STATUSES: Array<{ key: Order['status']; label: string }> = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'kitchen_prep', label: 'Kitchen Prep' },
  { key: 'chilled_transit', label: 'Chilled Transit' },
  { key: 'delivered', label: 'Delivered' },
];

export default function AdminScreen() {
  const router = useRouter();
  const { isAdmin, claimAdmin, loginAdmin, logout } = useAuth();

  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState('');

  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editKcal, setEditKcal] = useState('');
  const [editTemp, setEditTemp] = useState('');
  const [editTagline, setEditTagline] = useState('');

  const [newRecipeModal, setNewRecipeModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProtein, setNewProtein] = useState('Duck');
  const [newTagline, setNewTagline] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('1.32');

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

  const loadOverview = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setPanelError(null);
      try {
        const data = await api.adminGetOverview();
        setOverview(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load admin operations.';
        if (/session expired|authentication required|admin privileges/i.test(message)) {
          setAuthError(message);
          await logout();
          return;
        }
        setPanelError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [logout]
  );

  useEffect(() => {
    if (!isAdmin) {
      void checkStatus();
    } else {
      setCheckingAuth(false);
      void loadOverview(false);
    }
  }, [isAdmin, checkStatus, loadOverview]);

  const handleAdminSubmit = async () => {
    setAuthError(null);
    if (authStatus?.mode === 'unclaimed') {
      if (passcode.length < 8) {
        setAuthError('Passcode must be at least 8 characters.');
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
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
      await checkStatus();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: Order['status']) => {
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
            }
          : prev
      );
      setPanelNotice(`Order ${updated.orderNumber} marked ${status.replace('_', ' ')}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubStatus = async (subId: string, status: Subscription['status']) => {
    setBusyId(subId);
    setPanelError(null);
    setPanelNotice(null);
    try {
      await api.adminUpdateSubscription(subId, { status });
      await loadOverview(false);
      setPanelNotice(`Subscription marked ${status}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update subscription.');
    } finally {
      setBusyId(null);
    }
  };

  const saveRecipeEdit = async () => {
    if (!editingRecipe) return;
    setBusyId(editingRecipe._id);
    setPanelError(null);
    try {
      await api.adminUpdateRecipe(editingRecipe._id, {
        pricePer100g: Number(editPrice),
        kcalPer100g: Number(editKcal),
        cookingTempC: Number(editTemp),
        tagline: editTagline.trim(),
      });
      setEditingRecipe(null);
      await loadOverview(false);
      setPanelNotice('Recipe updated.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to update recipe.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateRecipe = async () => {
    setBusyId('new');
    setPanelError(null);
    try {
      await api.adminCreateRecipe({
        name: newName.trim(),
        proteinSource: newProtein.trim(),
        tagline: newTagline.trim(),
        description: newDescription.trim(),
        imageUrl: '/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg',
        cookingTempC: 82,
        kcalPer100g: 145,
        pricePer100g: Number(newPrice) || 1.32,
        ingredients: ['Human-Grade Protein', 'Organic Vegetables', 'Canine Mineral Premix'],
        guaranteedAnalysis: { proteinMin: 13, fatMin: 6.5, fiberMax: 1.8, moistureMax: 71 },
        allergens: [newProtein.trim().toLowerCase()],
        dietaryTags: ['Novel Protein', 'Chicken-Free'],
        lifeStages: ['Puppy', 'Adult', 'Senior'],
      });
      setNewRecipeModal(false);
      setNewName('');
      setNewTagline('');
      setNewDescription('');
      await loadOverview(false);
      setPanelNotice('New recipe published to menu.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to create recipe.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (overview?.orders || []).filter(
      (o) =>
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.dogName.toLowerCase().includes(q) ||
        o.shippingAddress.fullName.toLowerCase().includes(q)
    );
  }, [overview?.orders, orderSearch]);

  if (!isAdmin) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.iconRow}>
              <View style={styles.iconCircle}>
                {authStatus?.mode === 'unclaimed' ? (
                  <ShieldCheck size={20} color={colors.brand} />
                ) : (
                  <Lock size={20} color={colors.brand} />
                )}
              </View>
              <View style={styles.flex}>
                <Text style={styles.eyebrow}>OPERATIONS CONSOLE</Text>
                <Text style={styles.heading}>
                  {checkingAuth
                    ? 'Checking Admin Access...'
                    : authStatus?.mode === 'unclaimed'
                      ? 'Set Up Admin Passcode'
                      : 'Kitchen Admin Sign In'}
                </Text>
              </View>
            </View>

            {!checkingAuth && (
              <>
                <Text style={styles.subtitle}>
                  {authStatus?.mode === 'unclaimed'
                    ? 'Choose an 8+ character passcode to claim one-time Kitchen Admin access.'
                    : 'Enter your Kitchen Admin passcode to manage orders, batches, and recipes.'}
                </Text>

                {authError && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{authError}</Text>
                  </View>
                )}

                <Text style={styles.label}>ADMIN PASSCODE</Text>
                <TextInput
                  style={styles.input}
                  value={passcode}
                  onChangeText={setPasscode}
                  secureTextEntry
                  placeholder="Enter passcode"
                  placeholderTextColor={colors.inkSubtle}
                />

                {authStatus?.mode === 'unclaimed' && (
                  <>
                    <Text style={styles.label}>CONFIRM PASSCODE</Text>
                    <TextInput
                      style={styles.input}
                      value={confirmPasscode}
                      onChangeText={setConfirmPasscode}
                      secureTextEntry
                      placeholder="Re-enter passcode"
                      placeholderTextColor={colors.inkSubtle}
                    />
                  </>
                )}

                <Pressable
                  style={styles.primaryButton}
                  disabled={authSubmitting}
                  onPress={() => void handleAdminSubmit()}
                >
                  {authSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {authStatus?.mode === 'unclaimed' ? 'Claim Admin Access' : 'Unlock Console'}
                    </Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const metrics = overview?.metrics;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadOverview(true)}
            tintColor={colors.brand}
          />
        }
      >
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>KITCHEN OPERATIONS</Text>
            <Text style={styles.heading}>Larder &amp; Hound Admin</Text>
          </View>
          <Pressable
            style={styles.signOutBtn}
            onPress={async () => {
              await logout();
              router.back();
            }}
          >
            <LogOut size={15} color={colors.ink} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>

        {panelNotice && (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>{panelNotice}</Text>
          </View>
        )}
        {panelError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{panelError}</Text>
          </View>
        )}

        {/* KPI Grid */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>28-Day Run Rate</Text>
            <Text style={styles.kpiVal}>${(metrics?.monthlyRecurringRevenue ?? 0).toFixed(2)}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Active Plans</Text>
            <Text style={styles.kpiVal}>
              {metrics?.activeSubscriptions ?? 0}/{metrics?.totalSubscriptions ?? 0}
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Daily Output</Text>
            <Text style={styles.kpiVal}>
              {((metrics?.dailyCookedGrams ?? 0) / 1000).toFixed(2)} kg
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Pending Orders</Text>
            <Text style={styles.kpiVal}>{metrics?.pendingOrdersCount ?? 0}</Text>
          </View>
        </View>

        {/* Admin Section Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {(
            [
              { id: 'orders', label: 'Orders' },
              { id: 'kitchen', label: 'Kitchen Batch' },
              { id: 'subscriptions', label: 'Subscriptions' },
              { id: 'recipes', label: 'Recipes' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading && !overview ? (
          <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 24 }} />
        ) : activeTab === 'orders' ? (
          <View style={styles.stack}>
            <TextInput
              style={styles.input}
              value={orderSearch}
              onChangeText={setOrderSearch}
              placeholder="Search order #, dog, or recipient..."
              placeholderTextColor={colors.inkSubtle}
            />
            {filteredOrders.map((ord) => (
              <View key={ord._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{ord.orderNumber}</Text>
                  <Text style={styles.cardTitle}>${ord.totalPrice.toFixed(2)}</Text>
                </View>
                <Text style={styles.metaText}>
                  {ord.dogName} ({ord.breed}) · {ord.pouchesCount} pouches
                </Text>
                <Text style={styles.metaText}>
                  {ord.shippingAddress.fullName} — {ord.shippingAddress.city}, {ord.shippingAddress.state}
                </Text>
                <View style={styles.statusBtnsRow}>
                  {ORDER_STATUSES.map((st) => {
                    const active = ord.status === st.key;
                    return (
                      <Pressable
                        key={st.key}
                        disabled={busyId === ord._id}
                        style={[styles.miniPill, active && styles.miniPillActive]}
                        onPress={() => void handleOrderStatus(ord._id, st.key)}
                      >
                        <Text style={[styles.miniPillText, active && styles.miniPillTextActive]}>
                          {st.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        ) : activeTab === 'kitchen' ? (
          <View style={styles.stack}>
            {(overview?.kitchenBatch || []).map((row) => (
              <View key={row.slug} style={styles.card}>
                <Text style={styles.cardTitle}>{row.name}</Text>
                <Text style={styles.metaText}>
                  {row.proteinSource} · {row.activeDogsCount} active dogs
                </Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.batchMetric}>{row.dailyGrams.toLocaleString()} g / day</Text>
                  <Text style={styles.metaText}>{row.weeklyKg.toFixed(2)} kg / week</Text>
                </View>
              </View>
            ))}
          </View>
        ) : activeTab === 'subscriptions' ? (
          <View style={styles.stack}>
            {(overview?.subscriptions || []).map((sub) => (
              <View key={sub._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    {sub.dogName} ({sub.breed})
                  </Text>
                  <Text style={styles.eyebrow}>{sub.status.toUpperCase()}</Text>
                </View>
                <Text style={styles.metaText}>
                  {sub.dailyGrams}g/day · ${sub.totalPrice.toFixed(2)} ({sub.cadence}) · Next:{' '}
                  {sub.nextDeliveryDate}
                </Text>
                <View style={styles.statusBtnsRow}>
                  {sub.status !== 'active' && (
                    <Pressable
                      style={styles.miniPillActive}
                      onPress={() => void handleSubStatus(sub._id, 'active')}
                    >
                      <Text style={styles.miniPillTextActive}>Activate</Text>
                    </Pressable>
                  )}
                  {sub.status === 'active' && (
                    <Pressable
                      style={styles.miniPill}
                      onPress={() => void handleSubStatus(sub._id, 'paused')}
                    >
                      <Text style={styles.miniPillText}>Pause</Text>
                    </Pressable>
                  )}
                  {sub.status !== 'cancelled' && (
                    <Pressable
                      style={styles.miniPill}
                      onPress={() => void handleSubStatus(sub._id, 'cancelled')}
                    >
                      <Text style={styles.miniPillText}>Cancel</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.stack}>
            <Pressable style={styles.primaryButton} onPress={() => setNewRecipeModal(true)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Plus size={16} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Add New Recipe</Text>
              </View>
            </Pressable>

            {(overview?.recipes || []).map((r) => (
              <View key={r._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text style={styles.eyebrow}>
                      {r.proteinSource.toUpperCase()} · {r.cookingTempC}°C
                    </Text>
                    <Text style={styles.cardTitle}>{r.name}</Text>
                  </View>
                  <Pressable
                    style={styles.miniPill}
                    onPress={() => {
                      setEditingRecipe(r);
                      setEditPrice(String(r.pricePer100g));
                      setEditKcal(String(r.kcalPer100g));
                      setEditTemp(String(r.cookingTempC));
                      setEditTagline(r.tagline);
                    }}
                  >
                    <Text style={styles.miniPillText}>Edit</Text>
                  </Pressable>
                </View>
                <Text style={styles.metaText}>
                  ${r.pricePer100g.toFixed(2)} / 100g · {r.kcalPer100g} kcal/100g
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Edit Recipe Modal */}
      <Modal visible={Boolean(editingRecipe)} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit {editingRecipe?.name}</Text>
            <Pressable onPress={() => setEditingRecipe(null)}>
              <X size={20} color={colors.inkMuted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.label}>TAGLINE</Text>
            <TextInput style={styles.input} value={editTagline} onChangeText={setEditTagline} />
            <Text style={styles.label}>PRICE PER 100G ($)</Text>
            <TextInput
              style={styles.input}
              value={editPrice}
              onChangeText={setEditPrice}
              keyboardType="decimal-pad"
            />
            <Text style={styles.label}>KCAL PER 100G</Text>
            <TextInput
              style={styles.input}
              value={editKcal}
              onChangeText={setEditKcal}
              keyboardType="numeric"
            />
            <Text style={styles.label}>COOK TEMP (°C)</Text>
            <TextInput
              style={styles.input}
              value={editTemp}
              onChangeText={setEditTemp}
              keyboardType="numeric"
            />
            <Pressable style={styles.primaryButton} onPress={() => void saveRecipeEdit()}>
              <Text style={styles.primaryButtonText}>Save Changes</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Create Recipe Modal */}
      <Modal visible={newRecipeModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Small-Batch Recipe</Text>
            <Pressable onPress={() => setNewRecipeModal(false)}>
              <X size={20} color={colors.inkMuted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.label}>RECIPE NAME</Text>
            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              placeholder="Pasture Duck & Squash"
            />
            <Text style={styles.label}>PRIMARY PROTEIN</Text>
            <TextInput style={styles.input} value={newProtein} onChangeText={setNewProtein} />
            <Text style={styles.label}>TAGLINE</Text>
            <TextInput
              style={styles.input}
              value={newTagline}
              onChangeText={setNewTagline}
              placeholder="Short menu summary"
            />
            <Text style={styles.label}>DESCRIPTION</Text>
            <TextInput
              style={styles.input}
              value={newDescription}
              onChangeText={setNewDescription}
              placeholder="Full nutritional description"
            />
            <Text style={styles.label}>PRICE PER 100G ($)</Text>
            <TextInput
              style={styles.input}
              value={newPrice}
              onChangeText={setNewPrice}
              keyboardType="decimal-pad"
            />
            <Pressable style={styles.primaryButton} onPress={() => void handleCreateRecipe()}>
              <Text style={styles.primaryButtonText}>Publish Recipe</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  stack: { gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 16,
    gap: 10,
  },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.9, color: colors.brand },
  heading: { fontSize: 22, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, color: colors.inkMuted },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
  primaryButton: {
    marginTop: 4,
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  signOutBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signOutText: { fontSize: 12, fontWeight: '600', color: colors.ink },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  errorText: { fontSize: 13, color: colors.errorText },
  noticeBox: {
    backgroundColor: colors.brandTint,
    borderColor: colors.brand,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  noticeText: { fontSize: 13, color: colors.brand, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 14,
  },
  kpiLabel: { fontSize: 11, color: colors.inkMuted },
  kpiVal: { marginTop: 4, fontSize: 20, fontWeight: '700', color: colors.ink },
  tabsRow: { gap: 8, paddingVertical: 4 },
  tabPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: colors.brand },
  tabPillText: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  tabPillTextActive: { color: '#FFFFFF' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  metaText: { fontSize: 12, color: colors.inkMuted },
  batchMetric: { fontSize: 15, fontWeight: '700', color: colors.brand },
  statusBtnsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 4 },
  miniPill: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPillActive: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 7,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPillText: { fontSize: 11, fontWeight: '600', color: colors.inkMuted },
  miniPillTextActive: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
});
