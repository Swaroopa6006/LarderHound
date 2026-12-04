import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChefHat,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Moon,
  Utensils,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { usePlan } from '../../src/context/PlanContext';
import { api, resolveRecipeImageUrl } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';
import type { DogProfile, Recipe } from '../../src/types';

export default function MobileFeedingHub() {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { plannerConfig, boxItems } = usePlan();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [dogs, setDogs] = useState<DogProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHub() {
      setLoading(true);
      try {
        const recipeList = await api.listRecipes();
        if (active) setRecipes(Array.isArray(recipeList) ? recipeList : []);
        if (isAuthenticated && !isAdmin) {
          const dogList = await api.listDogs();
          if (active) setDogs(Array.isArray(dogList) ? dogList : []);
        } else if (active) {
          setDogs([]);
        }
      } catch {
        // Handled gracefully with empty states
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadHub();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isAdmin]);

  const primaryDog = dogs[0];
  const dailyGrams = primaryDog?.dailyGrams ?? 930;
  const pouchGrams = Math.round(dailyGrams / 2);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Mobile Top Greeting Header */}
        <View style={styles.topHeader}>
          <View style={styles.flex}>
            <Text style={styles.greetingEyebrow}>
              {isAuthenticated ? `WELCOME BACK, ${user?.name.split(' ')[0].toUpperCase()}` : 'LARDER & HOUND'}
            </Text>
            <Text style={styles.greetingTitle}>
              {primaryDog ? `${primaryDog.name}'s Daily Bowl` : 'Today’s Kitchen Hub'}
            </Text>
          </View>
          <Pressable style={styles.introChip} onPress={() => router.push('/onboarding')}>
            <Sparkles size={13} color={colors.brand} />
            <Text style={styles.introChipText}>App Intro</Text>
          </Pressable>
        </View>

        {/* Native Dark Feeding Card (Distinct Mobile Dashboard Card) */}
        <View style={styles.feedingCard}>
          <View style={styles.feedingHeader}>
            <View>
              <Text style={styles.feedingLabel}>
                {primaryDog
                  ? `${primaryDog.breed.toUpperCase()} · ${primaryDog.dailyCalories} KCAL/DAY`
                  : `${plannerConfig.dogName.toUpperCase()} · PREVIEW PLAN`}
              </Text>
              <Text style={styles.feedingTotal}>{dailyGrams}g Fresh Food / Day</Text>
            </View>
            <View style={styles.tempBadge}>
              <ChefHat size={14} color="#A7F3D0" />
              <Text style={styles.tempBadgeText}>82°C</Text>
            </View>
          </View>

          <View style={styles.pouchSplitRow}>
            <View style={styles.pouchBox}>
              <View style={styles.pouchIconRow}>
                <Sun size={14} color="#FDE68A" />
                <Text style={styles.pouchLabel}>AM POUCH</Text>
              </View>
              <Text style={styles.pouchWeight}>{pouchGrams}g</Text>
            </View>

            <View style={styles.pouchBox}>
              <View style={styles.pouchIconRow}>
                <Moon size={14} color="#A7F3D0" />
                <Text style={styles.pouchLabel}>PM POUCH</Text>
              </View>
              <Text style={styles.pouchWeight}>{pouchGrams}g</Text>
            </View>
          </View>

          <Pressable
            style={styles.feedingActionBtn}
            onPress={() => router.push('/(tabs)/builder')}
          >
            <Text style={styles.feedingActionText}>
              {primaryDog ? 'Adjust Portion or Swap Recipes' : 'Calculate Your Dog’s Exact Portion'}
            </Text>
          </Pressable>
        </View>

        {/* 2x2 Quick Action Tiles */}
        <View style={styles.quickGrid}>
          <Pressable style={styles.quickTile} onPress={() => router.push('/(tabs)/builder')}>
            <View style={styles.quickIcon}>
              <Scale size={18} color={colors.brand} />
            </View>
            <Text style={styles.quickTitle}>Portion Builder</Text>
            <Text style={styles.quickSub}>Breed &amp; kcal math</Text>
          </Pressable>

          <Pressable style={styles.quickTile} onPress={() => router.push('/(tabs)/recipes')}>
            <View style={styles.quickIcon}>
              <Utensils size={18} color={colors.brand} />
            </View>
            <Text style={styles.quickTitle}>Kitchen Menu</Text>
            <Text style={styles.quickSub}>{recipes.length || 4} fresh recipes</Text>
          </Pressable>

          <Pressable style={styles.quickTile} onPress={() => router.push('/(tabs)/box')}>
            <View style={styles.quickIcon}>
              <ShoppingBag size={18} color={colors.brand} />
            </View>
            <Text style={styles.quickTitle}>Meal Box</Text>
            <Text style={styles.quickSub}>
              {boxItems.length > 0 ? `${boxItems.length} box ready` : 'Free shipping $75+'}
            </Text>
          </Pressable>

          <Pressable style={styles.quickTile} onPress={() => router.push('/admin')}>
            <View style={styles.quickIcon}>
              <ShieldCheck size={18} color={colors.brand} />
            </View>
            <Text style={styles.quickTitle}>Kitchen Admin</Text>
            <Text style={styles.quickSub}>Orders &amp; batches</Text>
          </Pressable>
        </View>

        {/* Horizontal Featured Recipes Carousel */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Cooked Fresh Today</Text>
          <Pressable onPress={() => router.push('/(tabs)/recipes')}>
            <Text style={styles.seeAll}>See All</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.brand} style={{ marginVertical: 20 }} />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {recipes.map((r) => (
              <Pressable
                key={r._id}
                style={styles.recipeCard}
                onPress={() => router.push('/(tabs)/recipes')}
              >
                <Image
                  source={{ uri: resolveRecipeImageUrl(r.imageUrl) }}
                  style={styles.recipeImage}
                  resizeMode="cover"
                />
                <View style={styles.recipeInfo}>
                  <Text style={styles.recipeProtein}>{r.proteinSource.toUpperCase()}</Text>
                  <Text style={styles.recipeName} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={styles.recipePrice}>
                    ${r.pricePer100g.toFixed(2)}/100g · {r.kcalPer100g} kcal
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Guest Sign In Callout */}
        {!isAuthenticated && (
          <Pressable style={styles.authBanner} onPress={() => router.push('/auth')}>
            <View style={styles.flex}>
              <Text style={styles.authBannerTitle}>Sign in or try Maya &amp; Barnaby</Text>
              <Text style={styles.authBannerSub}>
                Sync saved dog profiles, delivery schedules, and orders.
              </Text>
            </View>
            <Text style={styles.authBannerCta}>Sign In</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 16, gap: 16 },
  flex: { flex: 1 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brand,
  },
  greetingTitle: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: '700',
    color: colors.ink,
  },
  introChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  introChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand,
  },
  feedingCard: {
    backgroundColor: '#141A16',
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  feedingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  feedingLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: '#A7F3D0',
  },
  feedingTotal: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tempBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tempBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A7F3D0',
  },
  pouchSplitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pouchBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
  },
  pouchIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pouchLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: '#D1D5DB',
  },
  pouchWeight: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  feedingActionBtn: {
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F9FAF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedingActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#141A16',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickTile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 14,
    gap: 4,
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  quickTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  quickSub: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand,
  },
  carousel: {
    gap: 12,
  },
  recipeCard: {
    width: 210,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: 'hidden',
  },
  recipeImage: {
    width: '100%',
    height: 118,
    backgroundColor: colors.surfaceMuted,
  },
  recipeInfo: {
    padding: 12,
    gap: 3,
  },
  recipeProtein: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.brand,
  },
  recipeName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  recipePrice: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  authBanner: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.brand,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  authBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  authBannerSub: {
    marginTop: 2,
    fontSize: 12,
    color: colors.inkMuted,
  },
  authBannerCta: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand,
  },
});
