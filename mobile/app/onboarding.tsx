import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, ChefHat, Scale, Sparkles, Truck, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { markOnboardingSeen } from '../src/lib/api';
import { colors } from '../src/theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  metricA: { label: string; value: string };
  metricB: { label: string; value: string };
  badgeText: string;
  icon: 'chef' | 'scale' | 'truck';
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'kitchen',
    eyebrow: '01 · SMALL-BATCH CULINARY',
    title: 'Know what goes into every bowl',
    description:
      'Human-grade pasture meats and organic vegetables gently steamed below 84°C—never extruded into brown pellets.',
    metricA: { label: 'COOKING TEMP', value: '78–84°C' },
    metricB: { label: 'WHOLE FOODS', value: '100%' },
    badgeText: 'USDA-Inspected Kitchens · Zero Fillers',
    icon: 'chef',
  },
  {
    id: 'portion',
    eyebrow: '02 · METABOLIC PRECISION',
    title: 'Portioned to breed & daily weight',
    description:
      'Veterinary RER equations calculate exact AM and PM pouch grams tailored to your dog’s size, age, and energy.',
    metricA: { label: 'AM / PM SPLIT', value: '465g × 2' },
    metricB: { label: 'DAILY TARGET', value: '1,345 kcal' },
    badgeText: '30+ Breed Factors · Sensitivity Filtering',
    icon: 'scale',
  },
  {
    id: 'delivery',
    eyebrow: '03 · CHILLED COLD-CHAIN',
    title: 'Fresh pouches on your schedule',
    description:
      'Delivered chilled in insulated boxes. Pause, skip a week, or rotate turkey, beef, salmon, and lamb in one tap.',
    metricA: { label: 'COLD PACK', value: '0–4°C' },
    metricB: { label: 'BOX CADENCE', value: 'Flexible' },
    badgeText: 'Free Shipping on Boxes $75+',
    icon: 'truck',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (!Number.isNaN(idx)) {
      setActiveIndex(Math.max(0, Math.min(SLIDES.length - 1, idx)));
    }
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      setSheetOpen(true);
    }
  };

  const enterAsGuest = async () => {
    await markOnboardingSeen();
    setSheetOpen(false);
    router.replace('/(tabs)');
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
      setDemoError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandDot} />
          <Text style={styles.brandName}>Larder &amp; Hound</Text>
        </View>
        <Pressable onPress={() => void enterAsGuest()} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      {/* Swipeable Onboarding Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            {/* Floating Visual Stat Cards */}
            <View style={styles.visualStage}>
              <View style={styles.floatingCardTop}>
                <View style={styles.floatingIcon}>
                  {item.icon === 'chef' ? (
                    <ChefHat size={20} color="#A7F3D0" />
                  ) : item.icon === 'scale' ? (
                    <Scale size={20} color="#A7F3D0" />
                  ) : (
                    <Truck size={20} color="#A7F3D0" />
                  )}
                </View>
                <View>
                  <Text style={styles.floatingLabel}>{item.metricA.label}</Text>
                  <Text style={styles.floatingValue}>{item.metricA.value}</Text>
                </View>
              </View>

              <View style={styles.floatingCardBottom}>
                <Text style={styles.floatingLabelDark}>{item.metricB.label}</Text>
                <Text style={styles.floatingValueDark}>{item.metricB.value}</Text>
              </View>

              <View style={styles.badgePill}>
                <Sparkles size={13} color="#A7F3D0" />
                <Text style={styles.badgeText}>{item.badgeText}</Text>
              </View>
            </View>

            {/* Editorial Copy */}
            <View style={styles.copyBlock}>
              <Text style={styles.eyebrow}>{item.eyebrow}</Text>
              <Text style={styles.headline}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          </View>
        )}
      />

      {/* Footer Controls */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[styles.dot, idx === activeIndex && styles.dotActive]}
            />
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [styles.ctaButton, pressed && styles.ctaButtonPressed]}
          onPress={handleNext}
        >
          <Text style={styles.ctaText}>
            {activeIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          </Text>
          <ArrowRight size={18} color="#141A16" />
        </Pressable>

        <Pressable onPress={() => setSheetOpen(true)} style={styles.alreadyLink}>
          <Text style={styles.alreadyText}>
            Already a member? <Text style={styles.alreadyAccent}>Sign In</Text>
          </Text>
        </Pressable>
      </View>

      {/* Get Started Bottom Action Sheet */}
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
              <View>
                <Text style={styles.sheetEyebrow}>WELCOME TO LARDER &amp; HOUND</Text>
                <Text style={styles.sheetTitle}>Choose how to begin</Text>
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

            <Pressable
              style={styles.sheetPrimaryBtn}
              onPress={() => void openAuth('register')}
            >
              <Text style={styles.sheetPrimaryText}>Create Member Account</Text>
            </Pressable>

            <Pressable
              style={styles.sheetSecondaryBtn}
              onPress={() => void openAuth('login')}
            >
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
                  Try Live Demo Account (Maya &amp; Barnaby)
                </Text>
              )}
            </Pressable>

            <Pressable style={styles.guestLink} onPress={() => void enterAsGuest()}>
              <Text style={styles.guestLinkText}>Explore Recipes &amp; Portion Builder First</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141A16',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#34D399',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F9FAF8',
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    gap: 28,
  },
  visualStage: {
    height: 235,
    backgroundColor: '#1B4D3E',
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  floatingCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(20, 26, 22, 0.72)',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  floatingIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(52, 211, 153, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#A7F3D0',
  },
  floatingValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  floatingCardBottom: {
    alignSelf: 'flex-end',
    backgroundColor: '#F9FAF8',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
  },
  floatingLabelDark: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.inkMuted,
  },
  floatingValueDark: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(20, 26, 22, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E5E7EB',
  },
  copyBlock: {
    gap: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#34D399',
  },
  headline: {
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 36,
    color: '#F9FAF8',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#D1D5DB',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#34D399',
  },
  ctaButton: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#F9FAF8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaButtonPressed: {
    backgroundColor: '#E5E7EB',
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#141A16',
  },
  alreadyLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  alreadyText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  alreadyAccent: {
    color: '#34D399',
    fontWeight: '700',
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheetBackdrop: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 32,
    gap: 12,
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
    marginBottom: 4,
  },
  sheetEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brand,
  },
  sheetTitle: {
    marginTop: 4,
    fontSize: 22,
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
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSecondaryText: {
    fontSize: 15,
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
    paddingVertical: 8,
  },
  guestLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
  },
});
