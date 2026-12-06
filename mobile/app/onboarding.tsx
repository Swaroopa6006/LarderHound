import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowRight,
  ChefHat,
  Mail,
  PawPrint,
  Scale,
  Sparkles,
  Truck,
  UserPlus,
  X,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { markOnboardingSeen, resolveRecipeImageUrl } from '../src/lib/api';
import { colors } from '../src/theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DeckSlide {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  leftCard: {
    image: string;
    label: string;
    value: string;
  };
  rightCard: {
    image: string;
    label: string;
    value: string;
  };
  floatingChip: string;
  icon: 'chef' | 'scale' | 'truck';
}

const SLIDES: DeckSlide[] = [
  {
    id: 'kitchen',
    tag: 'FRESH KITCHEN',
    title: 'Real cooked bowls,\nmade for your dog.',
    subtitle:
      'Small-batch human-grade turkey, wild salmon, beef, and lamb steamed gently at 82°C.',
    leftCard: {
      image: '/src/assets/images/hero_fresh_pet_meal_1796122106542.jpg',
      label: 'GENTLY STEAMED',
      value: '82°C Fresh',
    },
    rightCard: {
      image: '/src/assets/images/recipe_turkey_sweet_potato_1796122106890.jpg',
      label: 'WHOLE CUTS',
      value: 'Zero Fillers',
    },
    floatingChip: 'USDA-Inspected Kitchens',
    icon: 'chef',
  },
  {
    id: 'portions',
    tag: 'SMART PORTIONS',
    title: 'Calibrated to breed,\nweight & energy.',
    subtitle:
      'Every daily ration is measured to the gram and split cleanly into ready-to-serve AM & PM pouches.',
    leftCard: {
      image: '/src/assets/images/recipe_salmon_quinoa_1796122106844.jpg',
      label: 'AM / PM SPLIT',
      value: '465g × 2',
    },
    rightCard: {
      image: '/src/assets/images/recipe_beef_pumpkin_1796122107042.jpg',
      label: 'DAILY TARGET',
      value: '1,345 kcal',
    },
    floatingChip: '30+ Breed Factors Built In',
    icon: 'scale',
  },
  {
    id: 'control',
    tag: 'CHILLED BOX',
    title: 'Delivered cold,\nmanaged in one tap.',
    subtitle:
      'Pause weeks, swap recipes anytime, and track every insulated delivery right from your phone.',
    leftCard: {
      image: '/src/assets/images/recipe_lamb_zucchini_1796122107934.jpg',
      label: 'COLD-CHAIN',
      value: '0–4°C Pack',
    },
    rightCard: {
      image: '/src/assets/images/hero_fresh_pet_meal_1796122106542.jpg',
      label: 'SUBSCRIPTION',
      value: 'Skip Anytime',
    },
    floatingChip: 'Free Shipping on $75+ Boxes',
    icon: 'truck',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const listRef = useRef<FlatList<DeckSlide>>(null);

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

  const handlePrimaryPress = () => {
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
      setDemoError(err instanceof Error ? err.message : 'Unable to sign into demo account.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      {/* Ambient Botanical Backdrop Halo */}
      <View pointerEvents="none" style={styles.haloTop} />
      <View pointerEvents="none" style={styles.haloAccent} />

      {/* Minimal Header */}
      <View style={styles.topBar}>
        <View style={styles.brandBadge}>
          <View style={styles.brandIconWrap}>
            <PawPrint size={14} color="#0C1310" />
          </View>
          <Text style={styles.brandTitle}>Larder &amp; Hound</Text>
        </View>

        <Pressable onPress={() => void enterAsGuest()} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      {/* Swipeable Visual Deck */}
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
            {/* Tilted Layered Card Collage */}
            <View style={styles.deckStage}>
              <View style={styles.deckRing} />

              {/* Left Back Tilted Card */}
              <View style={[styles.tiltedCard, styles.leftTiltedCard]}>
                <Image
                  source={{ uri: resolveRecipeImageUrl(item.leftCard.image) }}
                  style={styles.cardPhoto}
                  resizeMode="cover"
                />
                <View style={styles.cardCaption}>
                  <Text style={styles.cardCaptionLabel}>{item.leftCard.label}</Text>
                  <Text style={styles.cardCaptionValue}>{item.leftCard.value}</Text>
                </View>
              </View>

              {/* Right Front Tilted Card */}
              <View style={[styles.tiltedCard, styles.rightTiltedCard]}>
                <Image
                  source={{ uri: resolveRecipeImageUrl(item.rightCard.image) }}
                  style={styles.cardPhoto}
                  resizeMode="cover"
                />
                <View style={styles.cardCaptionLight}>
                  <Text style={styles.cardCaptionLabelDark}>{item.rightCard.label}</Text>
                  <Text style={styles.cardCaptionValueDark}>{item.rightCard.value}</Text>
                </View>
              </View>

              {/* Floating Trust Pill */}
              <View style={styles.floatingChip}>
                {item.icon === 'chef' ? (
                  <ChefHat size={14} color="#34D399" />
                ) : item.icon === 'scale' ? (
                  <Scale size={14} color="#34D399" />
                ) : (
                  <Truck size={14} color="#34D399" />
                )}
                <Text style={styles.floatingChipText}>{item.floatingChip}</Text>
              </View>
            </View>

            {/* Clean Editorial Copy */}
            <View style={styles.copySection}>
              <Text style={styles.slideTag}>{item.tag}</Text>
              <Text style={styles.headline}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
          </View>
        )}
      />

      {/* Footer Actions */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <Pressable
              key={s.id}
              onPress={() => listRef.current?.scrollToIndex({ index: idx, animated: true })}
              style={[styles.dot, idx === activeIndex && styles.dotActive]}
            />
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [styles.getStartedBtn, pressed && styles.getStartedBtnPressed]}
          onPress={handlePrimaryPress}
        >
          <Text style={styles.getStartedText}>
            {activeIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          </Text>
          <ArrowRight size={18} color="#0C1310" />
        </Pressable>

        <Pressable onPress={() => setSheetOpen(true)} style={styles.signInLink}>
          <Text style={styles.signInMuted}>
            Already have an account? <Text style={styles.signInBold}>Sign In</Text>
          </Text>
        </Pressable>
      </View>

      {/* Slide-up Bright Action Sheet */}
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
                <Text style={styles.sheetEyebrow}>GET STARTED</Text>
                <Text style={styles.sheetTitle}>Sign in or explore fresh bowls</Text>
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
              <UserPlus size={18} color="#FFFFFF" />
              <Text style={styles.sheetPrimaryText}>Create Member Account</Text>
            </Pressable>

            <Pressable
              style={styles.sheetSecondaryBtn}
              onPress={() => void openAuth('login')}
            >
              <Mail size={17} color={colors.ink} />
              <Text style={styles.sheetSecondaryText}>Continue with Email</Text>
            </Pressable>

            <Pressable
              style={styles.sheetDemoBtn}
              disabled={demoLoading}
              onPress={() => void handleDemoStart()}
            >
              {demoLoading ? (
                <ActivityIndicator color={colors.brand} />
              ) : (
                <>
                  <Sparkles size={16} color={colors.brand} />
                  <Text style={styles.sheetDemoText}>
                    Try Live Demo (Maya &amp; Barnaby)
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable style={styles.guestBtn} onPress={() => void enterAsGuest()}>
              <Text style={styles.guestBtnText}>Browse Recipes Without Account</Text>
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
    backgroundColor: '#0C1310',
    position: 'relative',
  },
  haloTop: {
    position: 'absolute',
    top: -110,
    left: -60,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: 'rgba(27, 77, 62, 0.45)',
  },
  haloAccent: {
    position: 'absolute',
    top: 120,
    right: -90,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(52, 211, 153, 0.10)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 8,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F9FAF8',
    letterSpacing: -0.2,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#D1D5DB',
  },
  slide: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 14,
  },
  deckStage: {
    height: 295,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  deckRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: 'rgba(167, 243, 208, 0.16)',
    backgroundColor: 'rgba(27, 77, 62, 0.22)',
  },
  tiltedCard: {
    position: 'absolute',
    width: 172,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: '#16221D',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
    elevation: 8,
  },
  leftTiltedCard: {
    left: 12,
    top: 24,
    transform: [{ rotate: '-7deg' }],
  },
  rightTiltedCard: {
    right: 12,
    top: 50,
    transform: [{ rotate: '6deg' }],
    backgroundColor: '#F9FAF8',
  },
  cardPhoto: {
    width: '100%',
    height: 124,
    backgroundColor: '#1F332B',
  },
  cardCaption: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 2,
  },
  cardCaptionLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#6EE7B7',
  },
  cardCaptionValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardCaptionLight: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 2,
    backgroundColor: '#F9FAF8',
  },
  cardCaptionLabelDark: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.brand,
  },
  cardCaptionValueDark: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  floatingChip: {
    position: 'absolute',
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(12, 19, 16, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  floatingChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ECFDF5',
  },
  copySection: {
    gap: 10,
  },
  slideTag: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: '#34D399',
  },
  headline: {
    fontSize: 31,
    fontWeight: '700',
    lineHeight: 37,
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#B6C2BA',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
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
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  dotActive: {
    width: 26,
    backgroundColor: '#34D399',
  },
  getStartedBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  getStartedBtnPressed: {
    backgroundColor: '#E5E7EB',
  },
  getStartedText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0C1310',
  },
  signInLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  signInMuted: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  signInBold: {
    color: '#34D399',
    fontWeight: '700',
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
  },
  sheetBackdrop: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 22,
    paddingBottom: 32,
    gap: 11,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D5DBD1',
    marginBottom: 4,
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
    letterSpacing: 1.1,
    color: colors.brand,
  },
  sheetTitle: {
    marginTop: 3,
    fontSize: 21,
    fontWeight: '700',
    color: colors.ink,
  },
  sheetClose: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sheetPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sheetSecondaryBtn: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: '#F9FAF8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sheetSecondaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  sheetDemoBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  sheetDemoText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand,
  },
  guestBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  guestBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
  },
});
