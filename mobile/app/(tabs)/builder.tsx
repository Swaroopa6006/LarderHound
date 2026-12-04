import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ChevronDown, Scale, Search, ShoppingBag, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePlan } from '../../src/context/PlanContext';
import { api } from '../../src/lib/api';
import { BREED_LIST } from '../../src/lib/breeds';
import { colors } from '../../src/theme/colors';
import type {
  ActivityLevel,
  AgeStage,
  BodyCondition,
  Cadence,
  PlanType,
  PortionCalculationResult,
  Recipe,
} from '../../src/types';

const SENSITIVITY_OPTIONS = [
  { id: 'chicken', label: 'Chicken-Free' },
  { id: 'beef', label: 'Beef-Free' },
  { id: 'turkey', label: 'Turkey-Free' },
  { id: 'fish', label: 'Fish-Free' },
  { id: 'grains', label: 'Grain-Free' },
  { id: 'legumes', label: 'Legume-Free' },
];

export default function PortionBuilderScreen() {
  const router = useRouter();
  const { plannerConfig, setPlannerConfig, toggleRecipeSlug, addBoxItem } = usePlan();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [calculation, setCalculation] = useState<PortionCalculationResult | null>(null);
  const [loadingCalc, setLoadingCalc] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [weightText, setWeightText] = useState(String(plannerConfig.weight));
  const [breedModalOpen, setBreedModalOpen] = useState(false);
  const [breedSearch, setBreedSearch] = useState('');

  useEffect(() => {
    setWeightText(String(plannerConfig.weight));
  }, [plannerConfig.weight]);

  useEffect(() => {
    let active = true;
    api
      .listRecipes()
      .then((list) => {
        if (active) setRecipes(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        // Non-blocking; calculatePortion still runs on backend
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!plannerConfig.dogName.trim() || !plannerConfig.breed.trim() || plannerConfig.weight < 2) {
        return;
      }
      setLoadingCalc(true);
      setError(null);
      try {
        const result = await api.calculatePortion(plannerConfig);
        if (active) {
          setCalculation(result);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to calculate portion.');
        }
      } finally {
        if (active) {
          setLoadingCalc(false);
        }
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [plannerConfig]);

  const matchingBreeds = useMemo(() => {
    const q = breedSearch.trim().toLowerCase();
    if (!q) return BREED_LIST;
    return BREED_LIST.filter((b) => b.name.toLowerCase().includes(q));
  }, [breedSearch]);

  const toggleSensitivity = (id: string) => {
    setPlannerConfig((prev) => {
      const current = Array.isArray(prev.sensitivities) ? prev.sensitivities : [];
      const exists = current.includes(id);
      return {
        ...prev,
        sensitivities: exists ? current.filter((s) => s !== id) : [...current, id],
      };
    });
  };

  const handleWeightChange = (val: string) => {
    setWeightText(val);
    const num = Number(val);
    if (!Number.isNaN(num) && num >= 2 && num <= 250) {
      setPlannerConfig((prev) => ({ ...prev, weight: num }));
    }
  };

  const handleUnitChange = (unit: 'lbs' | 'kg') => {
    if (unit === plannerConfig.weightUnit) return;
    setPlannerConfig((prev) => {
      const converted =
        unit === 'kg'
          ? Math.max(2, Math.round(prev.weight * 0.453592))
          : Math.min(250, Math.round(prev.weight / 0.453592));
      return { ...prev, weightUnit: unit, weight: converted };
    });
  };

  const handleAddBox = () => {
    if (!calculation) return;
    addBoxItem(plannerConfig, calculation);
    router.push('/(tabs)/box');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.headerBlock}>
          <Text style={styles.eyebrow}>PORTION &amp; BOX BUILDER</Text>
          <Text style={styles.heading}>Tailor daily pouches to your dog</Text>
        </View>

        {/* Dog Profile Form */}
        <View style={styles.card}>
          <Text style={styles.label}>DOG&apos;S NAME</Text>
          <TextInput
            style={styles.input}
            value={plannerConfig.dogName}
            onChangeText={(text) =>
              setPlannerConfig((prev) => ({ ...prev, dogName: text }))
            }
            placeholder="e.g. Barnaby"
            placeholderTextColor={colors.inkSubtle}
            maxLength={40}
          />

          <Text style={[styles.label, styles.mt14]}>BREED</Text>
          <Pressable style={styles.pickerButton} onPress={() => setBreedModalOpen(true)}>
            <Text style={styles.pickerText}>{plannerConfig.breed}</Text>
            <ChevronDown size={18} color={colors.inkMuted} />
          </Pressable>

          <Text style={[styles.label, styles.mt14]}>WEIGHT</Text>
          <View style={styles.weightRow}>
            <TextInput
              style={[styles.input, styles.flex]}
              value={weightText}
              onChangeText={handleWeightChange}
              keyboardType="numeric"
              placeholder="62"
              placeholderTextColor={colors.inkSubtle}
            />
            <View style={styles.unitToggle}>
              {(['lbs', 'kg'] as const).map((unit) => {
                const active = plannerConfig.weightUnit === unit;
                return (
                  <Pressable
                    key={unit}
                    style={[styles.unitButton, active && styles.unitButtonActive]}
                    onPress={() => handleUnitChange(unit)}
                  >
                    <Text style={[styles.unitText, active && styles.unitTextActive]}>{unit}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Text style={[styles.label, styles.mt14]}>LIFE STAGE</Text>
          <View style={styles.chipRow}>
            {(['puppy', 'adult', 'senior'] as AgeStage[]).map((stage) => {
              const active = plannerConfig.ageStage === stage;
              return (
                <Pressable
                  key={stage}
                  style={[styles.optionChip, active && styles.optionChipActive]}
                  onPress={() => setPlannerConfig((prev) => ({ ...prev, ageStage: stage }))}
                >
                  <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                    {stage.charAt(0).toUpperCase() + stage.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, styles.mt14]}>ACTIVITY LEVEL</Text>
          <View style={styles.chipRow}>
            {(['low', 'moderate', 'active', 'working'] as ActivityLevel[]).map((act) => {
              const active = plannerConfig.activityLevel === act;
              return (
                <Pressable
                  key={act}
                  style={[styles.optionChip, active && styles.optionChipActive]}
                  onPress={() => setPlannerConfig((prev) => ({ ...prev, activityLevel: act }))}
                >
                  <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                    {act.charAt(0).toUpperCase() + act.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, styles.mt14]}>BODY CONDITION</Text>
          <View style={styles.chipRow}>
            {(
              [
                { id: 'underweight', label: 'Lean' },
                { id: 'ideal', label: 'Ideal' },
                { id: 'overweight', label: 'Overweight' },
              ] as Array<{ id: BodyCondition; label: string }>
            ).map((bc) => {
              const active = plannerConfig.bodyCondition === bc.id;
              return (
                <Pressable
                  key={bc.id}
                  style={[styles.optionChip, active && styles.optionChipActive]}
                  onPress={() => setPlannerConfig((prev) => ({ ...prev, bodyCondition: bc.id }))}
                >
                  <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                    {bc.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.switchTitle}>Spayed / Neutered</Text>
              <Text style={styles.switchSub}>Adjusts daily resting calorie factor</Text>
            </View>
            <Switch
              value={plannerConfig.neutered}
              onValueChange={(val) =>
                setPlannerConfig((prev) => ({ ...prev, neutered: val }))
              }
              trackColor={{ false: colors.inputBorder, true: colors.brand }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Sensitivities & Plan Options */}
        <View style={styles.card}>
          <Text style={styles.label}>DIETARY SENSITIVITIES</Text>
          <View style={styles.chipWrap}>
            {SENSITIVITY_OPTIONS.map((opt) => {
              const selected = plannerConfig.sensitivities.includes(opt.id);
              return (
                <Pressable
                  key={opt.id}
                  style={[styles.filterPill, selected && styles.filterPillActive]}
                  onPress={() => toggleSensitivity(opt.id)}
                >
                  <Text style={[styles.filterPillText, selected && styles.filterPillTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, styles.mt16]}>MEAL COVERAGE</Text>
          <View style={styles.chipRow}>
            {(
              [
                { id: 'full', label: '100% Fresh Plan' },
                { id: 'topper', label: '50% Fresh Topper' },
              ] as Array<{ id: PlanType; label: string }>
            ).map((pt) => {
              const active = plannerConfig.planType === pt.id;
              return (
                <Pressable
                  key={pt.id}
                  style={[styles.optionChip, active && styles.optionChipActive]}
                  onPress={() => setPlannerConfig((prev) => ({ ...prev, planType: pt.id }))}
                >
                  <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                    {pt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, styles.mt14]}>DELIVERY CADENCE</Text>
          <View style={styles.chipRow}>
            {(['weekly', 'biweekly', 'monthly'] as Cadence[]).map((cad) => {
              const active = plannerConfig.cadence === cad;
              return (
                <Pressable
                  key={cad}
                  style={[styles.optionChip, active && styles.optionChipActive]}
                  onPress={() => setPlannerConfig((prev) => ({ ...prev, cadence: cad }))}
                >
                  <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                    {cad.charAt(0).toUpperCase() + cad.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {recipes.length > 0 && (
            <>
              <Text style={[styles.label, styles.mt16]}>
                SELECTED RECIPES ({plannerConfig.selectedRecipeSlugs.length}/3)
              </Text>
              <View style={styles.recipeList}>
                {recipes.map((r) => {
                  const selected = plannerConfig.selectedRecipeSlugs.includes(r.slug);
                  return (
                    <Pressable
                      key={r._id}
                      style={[styles.recipeItem, selected && styles.recipeItemActive]}
                      onPress={() => toggleRecipeSlug(r.slug)}
                    >
                      <View style={styles.flex}>
                        <Text style={styles.recipeItemName}>{r.name}</Text>
                        <Text style={styles.recipeItemMeta}>
                          {r.proteinSource} · ${r.pricePer100g.toFixed(2)}/100g
                        </Text>
                      </View>
                      {selected && <Check size={16} color={colors.brand} />}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>

        {/* Live Calculation Result */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryTitleWrap}>
              <Scale size={18} color={colors.brand} />
              <Text style={styles.summaryTitle}>
                {plannerConfig.dogName.trim() || 'Your Dog'}&apos;s Daily Portion
              </Text>
            </View>
            {loadingCalc && <ActivityIndicator size="small" color={colors.brand} />}
          </View>

          {error && <Text style={styles.errorText}>{error}</Text>}

          {calculation ? (
            <>
              <View style={styles.metricsRow}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>DAILY GRAM TARGET</Text>
                  <Text style={styles.metricValue}>{calculation.dailyGrams}g</Text>
                  <Text style={styles.metricSub}>
                    AM {calculation.amPouchGrams}g / PM {calculation.pmPouchGrams}g
                  </Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>ENERGY NEEDS</Text>
                  <Text style={styles.metricValue}>{calculation.planDailyCalories} kcal</Text>
                  <Text style={styles.metricSub}>
                    {calculation.pouchesPerBox} pouches ({calculation.daysPerBox}d)
                  </Text>
                </View>
              </View>

              <Text style={styles.guidanceText}>{calculation.feedingGuidance}</Text>

              <View style={styles.priceFooter}>
                <View>
                  <Text style={styles.totalLabel}>{calculation.cadenceLabel}</Text>
                  <Text style={styles.totalPrice}>${calculation.totalPrice.toFixed(2)}</Text>
                  <Text style={styles.shippingNote}>
                    {calculation.shippingPrice === 0
                      ? 'Free chilled shipping included'
                      : `Includes $${calculation.shippingPrice.toFixed(2)} chilled shipping`}
                  </Text>
                </View>

                <Pressable
                  style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
                  onPress={handleAddBox}
                >
                  <ShoppingBag size={16} color="#FFFFFF" />
                  <Text style={styles.addButtonText}>Add Box</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <Text style={styles.loadingHint}>Enter valid dog profile to calculate portion...</Text>
          )}
        </View>
      </ScrollView>

      {/* Breed Picker Modal */}
      <Modal
        visible={breedModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setBreedModalOpen(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Dog Breed</Text>
            <Pressable onPress={() => setBreedModalOpen(false)} style={styles.closeButton}>
              <X size={20} color={colors.inkMuted} />
            </Pressable>
          </View>

          <View style={styles.searchBar}>
            <Search size={16} color={colors.inkMuted} />
            <TextInput
              style={styles.searchInput}
              value={breedSearch}
              onChangeText={setBreedSearch}
              placeholder="Search breed..."
              placeholderTextColor={colors.inkSubtle}
            />
          </View>

          <FlatList
            data={matchingBreeds}
            keyExtractor={(item) => item.name}
            renderItem={({ item }) => (
              <Pressable
                style={styles.breedRow}
                onPress={() => {
                  setPlannerConfig((prev) => ({
                    ...prev,
                    breed: item.name,
                    weight:
                      prev.weightUnit === 'lbs'
                        ? item.typicalWeightLbs
                        : Math.round(item.typicalWeightLbs * 0.453592),
                  }));
                  setBreedModalOpen(false);
                }}
              >
                <Text style={styles.breedName}>{item.name}</Text>
                <Text style={styles.breedMeta}>
                  {item.sizeClass} · ~{item.typicalWeightLbs} lbs
                </Text>
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 16, gap: 16 },
  flex: { flex: 1 },
  mt14: { marginTop: 14 },
  mt16: { marginTop: 16 },
  headerBlock: { marginBottom: 2 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: colors.brand },
  heading: { marginTop: 4, fontSize: 23, fontWeight: '700', color: colors.ink },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 16,
  },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, color: colors.inkMuted, marginBottom: 6 },
  input: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.ink,
  },
  pickerButton: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: { fontSize: 15, color: colors.ink },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  unitButton: { paddingHorizontal: 14, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  unitButtonActive: { backgroundColor: colors.surface },
  unitText: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  unitTextActive: { color: colors.ink },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  optionChip: {
    flex: 1,
    minWidth: 74,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  optionChipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  optionChipText: { fontSize: 12, fontWeight: '600', color: colors.inkMuted },
  optionChipTextActive: { color: '#FFFFFF' },
  switchRow: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchTitle: { fontSize: 14, fontWeight: '600', color: colors.ink },
  switchSub: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterPill: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillActive: { backgroundColor: colors.brand },
  filterPillText: { fontSize: 12, fontWeight: '600', color: colors.inkMuted },
  filterPillTextActive: { color: '#FFFFFF' },
  recipeList: { gap: 8 },
  recipeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.background,
  },
  recipeItemActive: { borderColor: colors.brand, backgroundColor: colors.brandTint },
  recipeItemName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  recipeItemMeta: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.brand,
    padding: 18,
    gap: 14,
  },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  errorText: { fontSize: 13, color: colors.errorText },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  metricLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, color: colors.inkMuted },
  metricValue: { marginTop: 4, fontSize: 20, fontWeight: '700', color: colors.brand },
  metricSub: { marginTop: 2, fontSize: 11, color: colors.inkMuted },
  guidanceText: { fontSize: 13, lineHeight: 19, color: colors.inkMuted },
  priceFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  totalLabel: { fontSize: 12, color: colors.inkMuted },
  totalPrice: { fontSize: 22, fontWeight: '700', color: colors.ink },
  shippingNote: { fontSize: 11, color: colors.brand },
  addButton: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addButtonPressed: { backgroundColor: colors.brandDark },
  addButtonText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  loadingHint: { fontSize: 13, color: colors.inkMuted },
  modalContainer: { flex: 1, backgroundColor: colors.surface },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    margin: 16,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink },
  breedRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breedName: { fontSize: 15, fontWeight: '600', color: colors.ink },
  breedMeta: { fontSize: 12, color: colors.inkMuted, textTransform: 'capitalize' },
});
