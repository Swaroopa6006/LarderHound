import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, Plus, RefreshCw, Utensils, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePlan } from '../../src/context/PlanContext';
import { api, resolveRecipeImageUrl } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';
import type { Recipe } from '../../src/types';

export default function RecipesScreen() {
  const { plannerConfig, toggleRecipeSlug } = usePlan();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeProtein, setActiveProtein] = useState<string>('All');
  const [inspectedRecipe, setInspectedRecipe] = useState<Recipe | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const loadRecipes = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await api.listRecipes();
      setRecipes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load recipes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRecipes(false);
  }, [loadRecipes]);

  const proteinFilters = useMemo(() => {
    const proteins = Array.from(
      new Set(recipes.map((r) => (r.proteinSource || '').trim()).filter(Boolean))
    );
    return ['All', ...(proteins.length > 0 ? proteins : ['Turkey', 'Beef', 'Fish', 'Lamb'])];
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    if (activeProtein === 'All') return recipes;
    return recipes.filter(
      (r) => (r.proteinSource || '').toLowerCase() === activeProtein.toLowerCase()
    );
  }, [recipes, activeProtein]);

  const selectedSlugs = Array.isArray(plannerConfig.selectedRecipeSlugs)
    ? plannerConfig.selectedRecipeSlugs
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={filteredRecipes}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadRecipes(true)}
            tintColor={colors.brand}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={styles.eyebrow}>SMALL-BATCH MENU</Text>
            <Text style={styles.heading}>Gently cooked recipes for every life stage</Text>
            <Text style={styles.subheading}>
              Select up to 3 recipes ({selectedSlugs.length}/3 in your plan).
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {proteinFilters.map((protein) => {
                const isActive = activeProtein === protein;
                return (
                  <Pressable
                    key={protein}
                    onPress={() => setActiveProtein(protein)}
                    style={[styles.filterChip, isActive && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                      {protein === 'All' ? 'All Recipes' : protein}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {error && (
              <View style={styles.errorCard}>
                <Text style={styles.errorTitle}>Unable to load kitchen recipes</Text>
                <Text style={styles.errorBody}>{error}</Text>
                <Pressable style={styles.retryButton} onPress={() => void loadRecipes(false)}>
                  <RefreshCw size={14} color="#FFFFFF" />
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={colors.brand} />
              <Text style={styles.loadingText}>Loading fresh recipes...</Text>
            </View>
          ) : !error ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No recipes found for this protein filter.</Text>
            </View>
          ) : null
        }
        renderItem={({ item: recipe }) => {
          const isSelected = selectedSlugs.includes(recipe.slug);
          const imgFailed = Boolean(failedImages[recipe.slug]);

          return (
            <View style={styles.card}>
              <Pressable onPress={() => setInspectedRecipe(recipe)} style={styles.imageContainer}>
                {!imgFailed ? (
                  <Image
                    source={{ uri: resolveRecipeImageUrl(recipe.imageUrl) }}
                    style={styles.cardImage}
                    resizeMode="cover"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [recipe.slug]: true }))
                    }
                  />
                ) : (
                  <View style={styles.imageFallback}>
                    <Utensils size={28} color={colors.brand} />
                    <Text style={styles.imageFallbackText}>{recipe.name}</Text>
                  </View>
                )}
              </Pressable>

              <View style={styles.cardBody}>
                <View style={styles.metaRow}>
                  <Text style={styles.metaProtein}>{recipe.proteinSource.toUpperCase()}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaKcal}>{recipe.kcalPer100g} kcal/100g</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaKcal}>{recipe.cookingTempC}°C</Text>
                </View>

                <Pressable onPress={() => setInspectedRecipe(recipe)}>
                  <Text style={styles.recipeTitle}>{recipe.name}</Text>
                </Pressable>

                <Text style={styles.recipeTagline}>{recipe.tagline}</Text>

                {Array.isArray(recipe.dietaryTags) && recipe.dietaryTags.length > 0 && (
                  <Text style={styles.tagsText}>
                    {recipe.dietaryTags.slice(0, 3).join(' · ')}
                  </Text>
                )}

                <View style={styles.cardFooter}>
                  <View style={styles.priceWrap}>
                    <Text style={styles.priceValue}>${recipe.pricePer100g.toFixed(2)}</Text>
                    <Text style={styles.priceUnit}> / 100g</Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => setInspectedRecipe(recipe)}
                      style={styles.nutritionButton}
                    >
                      <Text style={styles.nutritionButtonText}>Nutrition</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => toggleRecipeSlug(recipe.slug)}
                      style={[styles.selectButton, isSelected && styles.selectButtonActive]}
                    >
                      {isSelected ? (
                        <>
                          <Check size={14} color="#FFFFFF" />
                          <Text style={styles.selectTextActive}>In Plan</Text>
                        </>
                      ) : (
                        <>
                          <Plus size={14} color={colors.ink} />
                          <Text style={styles.selectText}>Select</Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Nutrition & Guaranteed Analysis Modal */}
      <Modal
        visible={Boolean(inspectedRecipe)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setInspectedRecipe(null)}
      >
        {inspectedRecipe && (
          <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.eyebrow}>
                  {inspectedRecipe.proteinSource.toUpperCase()} · COOKED AT{' '}
                  {inspectedRecipe.cookingTempC}°C
                </Text>
                <Text style={styles.modalTitle}>{inspectedRecipe.name}</Text>
              </View>
              <Pressable
                onPress={() => setInspectedRecipe(null)}
                style={styles.closeButton}
                accessibilityLabel="Close nutrition details"
              >
                <X size={20} color={colors.inkMuted} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              {!failedImages[inspectedRecipe.slug] ? (
                <Image
                  source={{ uri: resolveRecipeImageUrl(inspectedRecipe.imageUrl) }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.modalImageFallback}>
                  <Utensils size={32} color={colors.brand} />
                </View>
              )}

              <Text style={styles.modalDescription}>{inspectedRecipe.description}</Text>

              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>WHOLE INGREDIENTS</Text>
                {(inspectedRecipe.ingredients || []).map((ing) => (
                  <Text key={ing} style={styles.ingredientItem}>
                    • {ing}
                  </Text>
                ))}
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>GUARANTEED ANALYSIS (AS-FED)</Text>
                <View style={styles.analysisGrid}>
                  <View style={styles.analysisRow}>
                    <Text style={styles.analysisLabel}>Crude Protein (min)</Text>
                    <Text style={styles.analysisValue}>
                      {inspectedRecipe.guaranteedAnalysis.proteinMin}%
                    </Text>
                  </View>
                  <View style={styles.analysisRow}>
                    <Text style={styles.analysisLabel}>Crude Fat (min)</Text>
                    <Text style={styles.analysisValue}>
                      {inspectedRecipe.guaranteedAnalysis.fatMin}%
                    </Text>
                  </View>
                  <View style={styles.analysisRow}>
                    <Text style={styles.analysisLabel}>Crude Fiber (max)</Text>
                    <Text style={styles.analysisValue}>
                      {inspectedRecipe.guaranteedAnalysis.fiberMax}%
                    </Text>
                  </View>
                  <View style={styles.analysisRow}>
                    <Text style={styles.analysisLabel}>Moisture (max)</Text>
                    <Text style={styles.analysisValue}>
                      {inspectedRecipe.guaranteedAnalysis.moistureMax}%
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <View>
                <Text style={styles.priceValue}>${inspectedRecipe.pricePer100g.toFixed(2)}</Text>
                <Text style={styles.priceUnit}>
                  per 100g · {inspectedRecipe.kcalPer100g} kcal
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  toggleRecipeSlug(inspectedRecipe.slug);
                  setInspectedRecipe(null);
                }}
                style={styles.modalPrimaryButton}
              >
                <Text style={styles.modalPrimaryButtonText}>
                  {selectedSlugs.includes(inspectedRecipe.slug)
                    ? 'Selected in Plan'
                    : 'Add to Plan'}
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
    gap: 16,
  },
  headerBlock: {
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brand,
  },
  heading: {
    marginTop: 6,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
    color: colors.ink,
  },
  subheading: {
    marginTop: 4,
    fontSize: 13,
    color: colors.inkMuted,
  },
  filterRow: {
    paddingTop: 14,
    gap: 8,
  },
  filterChip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.brand,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  errorCard: {
    marginTop: 14,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.errorText,
  },
  errorBody: {
    fontSize: 13,
    color: colors.errorText,
  },
  retryButton: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brand,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loadingWrap: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 185,
    backgroundColor: colors.surfaceMuted,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  imageFallbackText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  cardBody: {
    padding: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaProtein: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.brand,
  },
  metaDot: {
    fontSize: 12,
    color: colors.inkSubtle,
  },
  metaKcal: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  recipeTitle: {
    marginTop: 6,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  recipeTagline: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  tagsText: {
    marginTop: 8,
    fontSize: 12,
    color: colors.inkSubtle,
  },
  cardFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  priceUnit: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nutritionButton: {
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  nutritionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  selectButton: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  selectButtonActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  selectText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  selectTextActive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
    gap: 12,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    padding: 16,
    gap: 18,
  },
  modalImage: {
    width: '100%',
    height: 210,
    borderRadius: 12,
  },
  modalImageFallback: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkMuted,
  },
  modalSection: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    paddingTop: 14,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: colors.ink,
    marginBottom: 4,
  },
  ingredientItem: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  analysisGrid: {
    gap: 8,
  },
  analysisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  analysisLabel: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  analysisValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  modalFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalPrimaryButton: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
