import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Calendar,
  Check,
  LogOut,
  Pause,
  Play,
  ShieldCheck,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { usePlan } from '../../src/context/PlanContext';
import { api } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';
import type { Cadence, DogProfile, Order, Recipe, Subscription } from '../../src/types';

export default function MemberPortalScreen() {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, login, logout } = useAuth();
  const { setPlannerConfig } = usePlan();

  const [dogs, setDogs] = useState<DogProfile[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busySubId, setBusySubId] = useState<string | null>(null);

  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [editCadence, setEditCadence] = useState<Cadence>('biweekly');
  const [editRecipes, setEditRecipes] = useState<string[]>([]);

  const loadAccountData = useCallback(async (isRefresh = false) => {
    if (!isAuthenticated || isAdmin) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [dogsList, subsList, ordersList, recipesList] = await Promise.all([
        api.listDogs(),
        api.listSubscriptions(),
        api.listOrders(),
        api.listRecipes(),
      ]);
      setDogs(dogsList);
      setSubscriptions(subsList);
      setOrders(ordersList);
      setRecipes(recipesList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load account records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    void loadAccountData(false);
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
    setEditingSub(sub);
    setEditCadence(sub.cadence);
    setEditRecipes(sub.recipeSlugs);
  };

  const toggleEditRecipe = (slug: string) => {
    setEditRecipes((prev) => {
      if (prev.includes(slug)) {
        return prev.length === 1 ? prev : prev.filter((s) => s !== slug);
      }
      return prev.length >= 3 ? [...prev.slice(1), slug] : [...prev, slug];
    });
  };

  const savePlanChanges = async () => {
    if (!editingSub || editRecipes.length === 0) return;
    setBusySubId(editingSub._id);
    setError(null);
    try {
      const updated = await api.updateSubscription(editingSub._id, {
        action: 'update_plan',
        cadence: editCadence,
        recipeSlugs: editRecipes,
      });
      setSubscriptions((prev) => prev.map((s) => (s._id === editingSub._id ? updated : s)));
      setEditingSub(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save plan updates.');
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

  const handleLoadDogIntoBuilder = (dog: DogProfile) => {
    setPlannerConfig((prev) => ({
      ...prev,
      dogName: dog.name,
      breed: dog.breed,
      weight: dog.weight,
      weightUnit: dog.weightUnit,
      ageStage: dog.ageStage,
      activityLevel: dog.activityLevel,
      bodyCondition: dog.bodyCondition,
      neutered: dog.neutered,
      sensitivities: Array.isArray(dog.sensitivities) ? dog.sensitivities : [],
    }));
    router.push('/(tabs)/builder');
  };

  const recipeNameBySlug = (slug: string) =>
    recipes.find((r) => r.slug === slug)?.name || slug;

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.eyebrow}>MEMBER PORTAL</Text>
            <Text style={styles.heading}>Sign in to manage your boxes</Text>
            <Text style={styles.subtitle}>
              View saved dog profiles, pause or skip upcoming deliveries, swap recipes, and track
              cold-chain shipments.
            </Text>

            <Pressable style={styles.primaryButton} onPress={() => router.push('/auth')}>
              <Text style={styles.primaryButtonText}>Sign In or Create Account</Text>
            </Pressable>

            <Pressable
              style={styles.secondaryButton}
              onPress={() => void login('maya@larderandhound.com', 'HoundKitchen2026!')}
            >
              <Text style={styles.secondaryButtonText}>
                Quick Demo Sign In (Maya &amp; Barnaby)
              </Text>
            </Pressable>
          </View>

          <View style={styles.adminCard}>
            <View style={styles.adminHeader}>
              <ShieldCheck size={20} color={colors.brand} />
              <Text style={styles.adminTitle}>Kitchen Operations</Text>
            </View>
            <Text style={styles.subtitle}>
              Manage fulfillment orders, daily kitchen batch weights, and recipe pricing.
            </Text>
            <Pressable style={styles.outlineButton} onPress={() => router.push('/admin')}>
              <Text style={styles.outlineButtonText}>Open Kitchen Admin Console</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadAccountData(true)}
            tintColor={colors.brand}
          />
        }
      >
        {/* Member Header */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.eyebrow}>MEMBER ACCOUNT</Text>
              <Text style={styles.heading}>{user?.name}</Text>
              <Text style={styles.metaText}>{user?.email}</Text>
            </View>
            <Pressable style={styles.signOutBtn} onPress={() => void logout()}>
              <LogOut size={15} color={colors.ink} />
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </View>
        </View>

        {isAdmin && (
          <View style={styles.adminCard}>
            <Text style={styles.adminTitle}>Signed in as Kitchen Admin</Text>
            <Pressable style={styles.primaryButton} onPress={() => router.push('/admin')}>
              <Text style={styles.primaryButtonText}>Open Kitchen Admin Console</Text>
            </Pressable>
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {loading && subscriptions.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.brand} />
          </View>
        ) : (
          !isAdmin && (
            <>
              {/* Subscriptions */}
              <Text style={styles.sectionHeading}>Meal Subscriptions ({subscriptions.length})</Text>
              {subscriptions.length === 0 ? (
                <View style={styles.card}>
                  <Text style={styles.subtitle}>No subscriptions yet.</Text>
                  <Pressable
                    style={styles.primaryButton}
                    onPress={() => router.push('/(tabs)/builder')}
                  >
                    <Text style={styles.primaryButtonText}>Open Portion Builder</Text>
                  </Pressable>
                </View>
              ) : (
                subscriptions.map((sub) => {
                  const isBusy = busySubId === sub._id;
                  return (
                    <View key={sub._id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <View style={styles.flex}>
                          <Text style={styles.eyebrow}>
                            {sub.planType === 'full' ? '100% FRESH' : '50% TOPPER'} ·{' '}
                            {sub.cadence.toUpperCase()}
                          </Text>
                          <Text style={styles.cardTitle}>
                            {sub.dogName} ({sub.breed})
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.statusBadge,
                            sub.status === 'active'
                              ? styles.statusActive
                              : sub.status === 'paused'
                                ? styles.statusPaused
                                : styles.statusMuted,
                          ]}
                        >
                          {sub.status.toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.statsGrid}>
                        <View style={styles.statCol}>
                          <Text style={styles.statLabel}>Daily Portion</Text>
                          <Text style={styles.statValue}>{sub.dailyGrams}g/d</Text>
                        </View>
                        <View style={styles.statCol}>
                          <Text style={styles.statLabel}>Box Total</Text>
                          <Text style={styles.statValue}>${sub.totalPrice.toFixed(2)}</Text>
                        </View>
                        <View style={styles.statCol}>
                          <Text style={styles.statLabel}>Next Dispatch</Text>
                          <View style={styles.dateRow}>
                            <Calendar size={12} color={colors.inkMuted} />
                            <Text style={styles.statValueSmall}>{sub.nextDeliveryDate}</Text>
                          </View>
                        </View>
                      </View>

                      <Text style={styles.recipesText}>
                        Recipes: {sub.recipeSlugs.map(recipeNameBySlug).join(' · ')}
                      </Text>

                      {sub.status !== 'cancelled' && (
                        <View style={styles.actionsWrap}>
                          <Pressable
                            style={styles.smallBtn}
                            disabled={isBusy}
                            onPress={() => openSwapEditor(sub)}
                          >
                            <Text style={styles.smallBtnText}>Swap Recipes</Text>
                          </Pressable>

                          <Pressable
                            style={styles.smallBtn}
                            disabled={isBusy}
                            onPress={() => void handleSubAction(sub._id, 'skip_next')}
                          >
                            <SkipForward size={13} color={colors.ink} />
                            <Text style={styles.smallBtnText}>Skip Next</Text>
                          </Pressable>

                          {sub.status === 'active' ? (
                            <Pressable
                              style={styles.smallBtn}
                              disabled={isBusy}
                              onPress={() => void handleSubAction(sub._id, 'pause')}
                            >
                              <Pause size={13} color={colors.ink} />
                              <Text style={styles.smallBtnText}>Pause</Text>
                            </Pressable>
                          ) : (
                            <Pressable
                              style={styles.smallBtnPrimary}
                              disabled={isBusy}
                              onPress={() => void handleSubAction(sub._id, 'resume')}
                            >
                              <Play size={13} color="#FFFFFF" />
                              <Text style={styles.smallBtnPrimaryText}>Resume</Text>
                            </Pressable>
                          )}

                          <Pressable
                            style={styles.smallBtnDanger}
                            disabled={isBusy}
                            onPress={() => void handleSubAction(sub._id, 'cancel')}
                          >
                            <Text style={styles.smallBtnDangerText}>Cancel</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                })
              )}

              {/* Saved Dog Profiles */}
              <Text style={styles.sectionHeading}>Saved Dog Profiles ({dogs.length})</Text>
              {dogs.map((dog) => (
                <View key={dog._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flex}>
                      <Text style={styles.cardTitle}>{dog.name}</Text>
                      <Text style={styles.metaText}>
                        {dog.breed} · {dog.weight} {dog.weightUnit} · {dog.dailyGrams}g/day (
                        {dog.dailyCalories} kcal)
                      </Text>
                    </View>
                    <Pressable onPress={() => void handleDeleteDog(dog._id)} style={{ padding: 4 }}>
                      <Trash2 size={16} color={colors.inkMuted} />
                    </Pressable>
                  </View>
                  <Pressable
                    style={styles.outlineButton}
                    onPress={() => handleLoadDogIntoBuilder(dog)}
                  >
                    <Text style={styles.outlineButtonText}>Load into Portion Builder</Text>
                  </Pressable>
                </View>
              ))}

              {/* Orders */}
              <Text style={styles.sectionHeading}>Recent Orders ({orders.length})</Text>
              {orders.map((ord) => (
                <View key={ord._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{ord.orderNumber}</Text>
                    <Text style={styles.cardTitle}>${ord.totalPrice.toFixed(2)}</Text>
                  </View>
                  <Text style={styles.metaText}>
                    {ord.dogName} · {ord.pouchesCount} pouches · Status:{' '}
                    {ord.status.replace('_', ' ')}
                  </Text>
                  <Text style={styles.metaText}>{ord.recipeNames.join(', ')}</Text>
                </View>
              ))}

              <View style={styles.adminCard}>
                <View style={styles.adminHeader}>
                  <ShieldCheck size={18} color={colors.brand} />
                  <Text style={styles.adminTitle}>Kitchen Admin Operations</Text>
                </View>
                <Pressable style={styles.outlineButton} onPress={() => router.push('/admin')}>
                  <Text style={styles.outlineButtonText}>Open Kitchen Admin Console</Text>
                </Pressable>
              </View>
            </>
          )
        )}
      </ScrollView>

      {/* Swap Recipes & Cadence Modal */}
      <Modal
        visible={Boolean(editingSub)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditingSub(null)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Update {editingSub?.dogName}&apos;s Plan</Text>
            <Pressable onPress={() => setEditingSub(null)} style={styles.closeBtn}>
              <X size={20} color={colors.inkMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.eyebrow}>DELIVERY CADENCE</Text>
            <View style={styles.cadenceRow}>
              {(['weekly', 'biweekly', 'monthly'] as Cadence[]).map((cad) => {
                const active = editCadence === cad;
                return (
                  <Pressable
                    key={cad}
                    style={[styles.cadenceChip, active && styles.cadenceChipActive]}
                    onPress={() => setEditCadence(cad)}
                  >
                    <Text style={[styles.cadenceText, active && styles.cadenceTextActive]}>
                      {cad.charAt(0).toUpperCase() + cad.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.eyebrow, { marginTop: 16 }]}>
              RECIPES IN ROTATION ({editRecipes.length}/3)
            </Text>
            <View style={{ gap: 8 }}>
              {recipes.map((r) => {
                const selected = editRecipes.includes(r.slug);
                return (
                  <Pressable
                    key={r._id}
                    style={[styles.recipeOpt, selected && styles.recipeOptActive]}
                    onPress={() => toggleEditRecipe(r.slug)}
                  >
                    <Text style={styles.recipeOptText}>{r.name}</Text>
                    {selected && <Check size={16} color={colors.brand} />}
                  </Pressable>
                );
              })}
            </View>

            <Pressable style={styles.primaryButton} onPress={() => void savePlanChanges()}>
              <Text style={styles.primaryButtonText}>Save Plan Changes</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 16, gap: 14 },
  flex: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 16,
    gap: 10,
  },
  adminCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  adminHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  adminTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.9, color: colors.brand },
  heading: { marginTop: 4, fontSize: 22, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  metaText: { fontSize: 13, color: colors.inkMuted },
  sectionHeading: { marginTop: 6, fontSize: 16, fontWeight: '700', color: colors.ink },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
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
  statusBadge: { fontSize: 11, fontWeight: '700' },
  statusActive: { color: colors.brand },
  statusPaused: { color: '#B45309' },
  statusMuted: { color: colors.inkMuted },
  statsGrid: { flexDirection: 'row', gap: 10, paddingTop: 4 },
  statCol: { flex: 1 },
  statLabel: { fontSize: 11, color: colors.inkMuted },
  statValue: { marginTop: 2, fontSize: 14, fontWeight: '700', color: colors.ink },
  statValueSmall: { fontSize: 12, fontWeight: '600', color: colors.ink },
  dateRow: { marginTop: 2, flexDirection: 'row', alignItems: 'center', gap: 4 },
  recipesText: { fontSize: 13, color: colors.inkMuted },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 6 },
  smallBtn: {
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smallBtnText: { fontSize: 12, fontWeight: '600', color: colors.ink },
  smallBtnPrimary: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smallBtnPrimaryText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  smallBtnDanger: {
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnDangerText: { fontSize: 12, fontWeight: '600', color: colors.errorText },
  primaryButton: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  secondaryButton: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  outlineButton: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButtonText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  errorText: { fontSize: 13, color: colors.errorText },
  loadingWrap: { paddingVertical: 40, alignItems: 'center' },
  modalContainer: { flex: 1, backgroundColor: colors.surface },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: { padding: 16, gap: 12 },
  cadenceRow: { flexDirection: 'row', gap: 8 },
  cadenceChip: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cadenceChipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  cadenceText: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  cadenceTextActive: { color: '#FFFFFF' },
  recipeOpt: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recipeOptActive: { borderColor: colors.brand, backgroundColor: colors.brandTint },
  recipeOptText: { fontSize: 14, fontWeight: '600', color: colors.ink },
});
