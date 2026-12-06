import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  Heart,
  PawPrint,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { usePlan } from '../src/context/PlanContext';
import { markOnboardingSeen, resolveRecipeImageUrl } from '../src/lib/api';
import { colors } from '../src/theme/colors';

interface SizePreset {
  id: string;
  label: string;
  range: string;
  dailyGuide: string;
  weight: number;
  breed: string;
}

const SIZE_PRESETS: SizePreset[] = [
  {
    id: 'small',
    label: 'Small Breed',
    range: 'Up to 20 lbs',
    dailyGuide: '~280g / day',
    weight: 16,
    breed: 'Cavalier King Charles',
  },
  {
    id: 'medium',
    label: 'Medium Breed',
    range: '21 – 45 lbs',
    dailyGuide: '~540g / day',
    weight: 34,
    breed: 'Australian Shepherd',
  },
  {
    id: 'large',
    label: 'Large Breed',
    range: '46 – 80 lbs',
    dailyGuide: '~930g / day',
    weight: 62,
    breed: 'Golden Retriever',
  },
  {
    id: 'giant',
    label: 'Giant Breed',
    range: '81+ lbs',
    dailyGuide: '~1,280g / day',
    weight: 95,
    breed: 'Bernese Mountain Dog',
  },
];

const PROTEIN_PICKS = [
  {
    slug: 'pasture-turkey-sweet-potato',
    title: 'Pasture Turkey',
    note: 'Sweet potato & kale',
    image: '/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg',
  },
  {
    slug: 'wild-salmon-quinoa',
    title: 'Wild Salmon',
    note: 'Quinoa & omega greens',
    image: '/src/assets/images/recipe_salmon_quinoa_1796122106844.jpg',
  },
  {
    slug: 'grass-fed-beef-pumpkin',
    title: 'Grass-Fed Beef',
    note: 'Roasted pumpkin & kelp',
    image: '/src/assets/images/recipe_beef_pumpkin_1796122107042.jpg',
  },
  {
    slug: 'meadow-lamb-zucchini',
    title: 'Meadow Lamb',
    note: 'Zucchini & chia grain',
    image: '/src/assets/images/recipe_lamb_zucchini_1796122107934.jpg',
  },
];

const TOTAL_STEPS = 3;

export default function OnboardingScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { plannerConfig, setPlannerConfig, toggleRecipeSlug } = usePlan();

  const [step, setStep] = useState(0);
  const [selectedSizeId, setSelectedSizeId] = useState<string>('large');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleSelectSize = (preset: SizePreset) => {
    setSelectedSizeId(preset.id);
    setPlannerConfig((prev) => ({
      ...prev,
      weight: preset.weight,
      weightUnit: 'lbs',
      breed: preset.breed,
    }));
  };

  const enterApp = async () => {
    await markOnboardingSeen();
    setSheetOpen(false);
    router.replace('/(tabs)');
  };

  const openBuilder = async () => {
    await markOnboardingSeen();
    setSheetOpen(false);
    router.replace('/(tabs)/builder');
  };

  const openAuth = async (mode: 'login' | 'register') => {
    await markOnboardingSeen();
    setSheetOpen(false);
    router.replace(`/auth?mode=${mode}`);
  };

  const handleDemoStart = async () => {
    setDemoError(null);
    setDemoLoading(true);
    try {
      await login('maya@larderandhound.com', 'HoundKitchen2026!');
      await markOnboardingSeen();
      setSheetOpen(false);
      router.replace('/(tabs)');
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Unable to sign into demo account.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      setSheetOpen(true);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Progress Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          {step > 0 ? (
            <Pressable
              onPress={() => setStep((s) => Math.max(0, s - 1))}
              style={styles.backIconBtn}
              accessibilityLabel="Previous step"
            >
              <ArrowLeft size={18} color={colors.ink} />
            </Pressable>
          ) : (
            <View style={styles.brandMark}>
              <PawPrint size={15} color="#FFFFFF" />
            </View>
          )}
          <Text style={styles.stepBadge}>
            STEP {step + 1} OF {TOTAL_STEPS}
          </Text>
        </View>

        <Pressable onPress={() => void enterApp()} style={styles.skipPill}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      {/* Segmented Step Progress Bar */}
      <View style={styles.progressTrackRow}>
        {[0, 1, 2].map((idx) => (
          <View
            key={idx}
            style={[
              styles.progressSegment,
              idx <= step ? styles.progressSegmentActive : styles.progressSegmentIdle,
            ]}
          />
        ))}
      </View>

      {/* Main Step Content */}
      <ScrollView
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 && (
          <View style={styles.stepContainer}>
            <View style={styles.heroCard}>
              <Image
                source={{
                  uri: resolveRecipeImageUrl(
                    '/src/assets/images/hero_fresh_pet_meal_1796122106542.jpg'
                  ),
                }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.heroOverlayTag}>
                <Sparkles size={13} color={colors.brand} />
                <Text style={styles.heroOverlayText}>Fresh Human-Grade Kitchen</Text>
              </View>
            </View>

            <View style={styles.titleBlock}>
              <Text style={styles.kicker}>LARDER &amp; HOUND MOBILE</Text>
              <Text style={styles.title}>Real bowls, tailored to your dog.</Text>
              <Text style={styles.subtitle}>
                Vet-calibrated AM &amp; PM pouches cooked gently at 82°C and chilled straight to
                your doorstep.
              </Text>
            </View>

            <View style={styles.benefitList}>
              <View style={styles.benefitItem}>
                <View style={styles.benefitIconBox}>
                  <ChefHat size={18} color={colors.brand} />
                </View>
                <View style={styles.benefitTextCol}>
                  <Text style={styles.benefitTitle}>Whole-Cut Small Batches</Text>
                  <Text style={styles.benefitDesc}>
                    100% USDA-inspected pasture meats and whole garden produce.
                  </Text>
                </View>
              </View>

              <View style={styles.benefitItem}>
                <View style={styles.benefitIconBox}>
                  <Heart size={18} color={colors.brand} />
                </View>
                <View style={styles.benefitTextCol}>
                  <Text style={styles.benefitTitle}>Breed-Calibrated Grams</Text>
                  <Text style={styles.benefitDesc}>
                    Exact calorie targets split cleanly into ready-to-serve pouches.
                  </Text>
                </View>
              </View>

              <View style={styles.benefitItem}>
                <View style={styles.benefitIconBox}>
                  <ShieldCheck size={18} color={colors.brand} />
                </View>
                <View style={styles.benefitTextCol}>
                  <Text style={styles.benefitTitle}>One-Tap Box Control</Text>
                  <Text style={styles.benefitDesc}>
                    Pause, skip weeks, or swap proteins anytime from your phone.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {step === 1 && (
          <View style={styles.stepContainer}>
            <View style={styles.titleBlock}>
              <Text style={styles.kicker}>QUICK PERSONALIZATION</Text>
              <Text style={styles.title}>Who are we cooking for?</Text>
              <Text style={styles.subtitle}>
                Set your dog&apos;s name and build size below—we&apos;ll prefill your daily portion
                hub automatically.
              </Text>
            </View>

            <View style={styles.inputCard}>
              <Text style={styles.inputLabel}>DOG&apos;S NAME</Text>
              <TextInput
                value={plannerConfig.dogName}
                onChangeText={(text) =>
                  setPlannerConfig((prev) => ({ ...prev, dogName: text }))
                }
                placeholder="e.g. Barnaby"
                placeholderTextColor={colors.inkSubtle}
                style={styles.nameInput}
              />
            </View>

            <View>
              <Text style={styles.sectionLabel}>SELECT SIZE PROFILE</Text>
              <View style={styles.sizeGrid}>
                {SIZE_PRESETS.map((preset) => {
                  const active = selectedSizeId === preset.id;
                  return (
                    <Pressable
                      key={preset.id}
                      onPress={() => handleSelectSize(preset)}
                      style={[styles.sizeCard, active && styles.sizeCardActive]}
                    >
                      <View style={styles.sizeCardTop}>
                        <Text style={[styles.sizeTitle, active && styles.sizeTitleActive]}>
                          {preset.label}
                        </Text>
                        {active && (
                          <View style={styles.checkBadge}>
                            <Check size={12} color="#FFFFFF" />
                          </View>
                        )}
                      </View>
                      <Text style={styles.sizeRange}>{preset.range}</Text>
                      <View style={[styles.guidePill, active && styles.guidePillActive]}>
                        <Text style={[styles.guideText, active && styles.guideTextActive]}>
                          {preset.dailyGuide}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContainer}>
            <View style={styles.titleBlock}>
              <Text style={styles.kicker}>CURATE FIRST BOX</Text>
              <Text style={styles.title}>
                Pick {plannerConfig.dogName.trim() || 'your dog'}&apos;s favorites
              </Text>
              <Text style={styles.subtitle}>
                Select up to 3 gently cooked recipes to rotate in your upcoming chilled box.
              </Text>
            </View>

            <View style={styles.recipeGrid}>
              {PROTEIN_PICKS.map((recipe) => {
                const selected = plannerConfig.selectedRecipeSlugs.includes(recipe.slug);
                return (
                  <Pressable
                    key={recipe.slug}
                    onPress={() => toggleRecipeSlug(recipe.slug)}
                    style={[styles.recipePickCard, selected && styles.recipePickCardActive]}
                  >
                    <Image
                      source={{ uri: resolveRecipeImageUrl(recipe.image) }}
                      style={styles.recipeThumb}
                      resizeMode="cover"
                    />
                    {selected && (
                      <View style={styles.recipeSelectedPin}>
                        <Check size={13} color="#FFFFFF" />
                      </View>
                    )}
                    <View style={styles.recipePickBody}>
                      <Text style={styles.recipePickTitle} numberOfLines={1}>
                        {recipe.title}
                      </Text>
                      <Text style={styles.recipePickNote} numberOfLines={1}>
                        {recipe.note}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.summaryStrip}>
              <Text style={styles.summaryText}>
                Ready for{' '}
                <Text style={styles.summaryStrong}>
                  {plannerConfig.dogName.trim() || 'your dog'}
                </Text>{' '}
                ({plannerConfig.weight} {plannerConfig.weightUnit}) ·{' '}
                {plannerConfig.selectedRecipeSlugs.length} recipe
                {plannerConfig.selectedRecipeSlugs.length === 1 ? '' : 's'} selected
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Navigation */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.primaryBtnPressed]}
          onPress={handleNext}
        >
          <Text style={styles.primaryBtnText}>
            {step === 0
              ? 'Personalize Dog Profile'
              : step === 1
                ? 'Choose Fresh Recipes'
                : 'Finish & Start Exploring'}
          </Text>
          <ArrowRight size={18} color="#FFFFFF" />
        </Pressable>

        <Pressable onPress={() => setSheetOpen(true)} style={styles.signInRow}>
          <Text style={styles.signInPrompt}>
            Already have a box? <Text style={styles.signInAccent}>Sign In or Try Demo</Text>
          </Text>
        </Pressable>
      </View>

      {/* Account & Entry Bottom Sheet */}
      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setSheetOpen(false)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleWrap}>
                <Text style={styles.sheetEyebrow}>WELCOME TO LARDER &amp; HOUND</Text>
                <Text style={styles.sheetTitle}>
                  {plannerConfig.dogName.trim()
                    ? `${plannerConfig.dogName.trim()}'s Kitchen Plan is Ready`
                    : 'Choose how to continue'}
                </Text>
              </View>
              <Pressable onPress={() => setSheetOpen(false)} style={styles.sheetClose}>
                <X size={18} color={colors.inkMuted} />
              </Pressable>
            </View>

            {demoError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{demoError}</Text>
              </View>
            )}

            <Pressable style={styles.sheetPrimaryBtn} onPress={() => void openBuilder()}>
              <Text style={styles.sheetPrimaryText}>
                Calculate {plannerConfig.dogName.trim() || 'Dog'}&apos;s Exact Portions
              </Text>
            </Pressable>

            <Pressable style={styles.sheetSecondaryBtn} onPress={() => void openAuth('register')}>
              <Text style={styles.sheetSecondaryText}>Create Member Account</Text>
            </Pressable>

            <Pressable style={styles.sheetSecondaryBtn} onPress={() => void openAuth('login')}>
              <Text style={styles.sheetSecondaryText}>Sign In with Email</Text>
            </Pressable>

            <Pressable
              style={styles.sheetDemoBtn}
              disabled={demoLoading}
              onPress={() => void handleDemoStart()}
            >
              {demoLoading ? (
                <ActivityIndicator color={colors.brand} />
              ) : (
                <Text style={styles.sheetDemoText}>
                  Try Live Demo Member (Maya &amp; Barnaby)
                </Text>
              )}
            </Pressable>

            <Pressable style={styles.guestLink} onPress={() => void enterApp()}>
              <Text style={styles.guestLinkText}>Go to Daily Feeding Hub</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadge: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.inkMuted,
  },
  skipPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  progressTrackRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressSegmentActive: {
    backgroundColor: colors.brand,
  },
  progressSegmentIdle: {
    backgroundColor: colors.surfaceBorder,
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  stepContainer: {
    gap: 18,
  },
  heroCard: {
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlayTag: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(249, 250, 248, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  heroOverlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand,
  },
  titleBlock: {
    gap: 6,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: colors.brand,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 33,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  benefitList: {
    gap: 10,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 14,
    padding: 12,
  },
  benefitIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitTextCol: {
    flex: 1,
    gap: 2,
  },
  benefitTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  benefitDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkMuted,
  },
  inputCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: colors.inkMuted,
  },
  nameInput: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: colors.inkMuted,
    marginBottom: 10,
  },
  sizeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sizeCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.surfaceBorder,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  sizeCardActive: {
    borderColor: colors.brand,
    backgroundColor: 'rgba(27, 77, 62, 0.05)',
  },
  sizeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  sizeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    flex: 1,
  },
  sizeTitleActive: {
    color: colors.brand,
  },
  checkBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeRange: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  guidePill: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: colors.surfaceMuted,
  },
  guidePillActive: {
    backgroundColor: colors.brandTint,
  },
  guideText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkMuted,
  },
  guideTextActive: {
    color: colors.brand,
  },
  recipeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  recipePickCard: {
    width: '48%',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    position: 'relative',
  },
  recipePickCardActive: {
    borderColor: colors.brand,
  },
  recipeThumb: {
    width: '100%',
    height: 116,
    backgroundColor: colors.surfaceMuted,
  },
  recipeSelectedPin: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipePickBody: {
    padding: 10,
    gap: 2,
  },
  recipePickTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  recipePickNote: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  summaryStrip: {
    backgroundColor: colors.brandTint,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 13,
    color: colors.brand,
    textAlign: 'center',
  },
  summaryStrong: {
    fontWeight: '700',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnPressed: {
    backgroundColor: colors.brandDark,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  signInRow: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  signInPrompt: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  signInAccent: {
    fontWeight: '700',
    color: colors.brand,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(20, 26, 22, 0.48)',
  },
  sheetBackdrop: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 30,
    gap: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.inputBorder,
    marginBottom: 6,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 4,
  },
  sheetTitleWrap: {
    flex: 1,
  },
  sheetEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brand,
  },
  sheetTitle: {
    marginTop: 4,
    fontSize: 21,
    fontWeight: '700',
    color: colors.ink,
  },
  sheetClose: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    fontSize: 13,
    color: colors.errorText,
  },
  sheetPrimaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sheetSecondaryBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  sheetDemoBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetDemoText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand,
  },
  guestLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  guestLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
  },
});
