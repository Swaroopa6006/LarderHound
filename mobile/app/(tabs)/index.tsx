import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { API_BASE, api } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';

export default function MobileHomeScreen() {
  const router = useRouter();
  const { user, initializing, isAuthenticated, logout } = useAuth();
  const [recipesCount, setRecipesCount] = useState<number | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkBackend() {
      try {
        const list = await api.listRecipes();
        if (active) {
          setRecipesCount(list.length);
          setApiError(null);
        }
      } catch (err) {
        if (active) {
          setApiError(err instanceof Error ? err.message : 'Kitchen API unavailable');
        }
      }
    }
    void checkBackend();
    return () => {
      active = false;
    };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>HUMAN-GRADE CANINE NUTRITION</Text>
          <Text style={styles.headline}>Fresh small-batch meals portioned for your dog</Text>
          <Text style={styles.copy}>
            Mobile app connected directly to your Larder & Hound kitchen API ({API_BASE}).
          </Text>

          <View style={styles.statusRow}>
            {recipesCount !== null ? (
              <View style={styles.statusBadge}>
                <CheckCircle2 size={15} color={colors.brand} />
                <Text style={styles.statusText}>
                  Kitchen API Connected · {recipesCount} active recipes
                </Text>
              </View>
            ) : apiError ? (
              <Text style={styles.errorText}>{apiError}</Text>
            ) : (
              <View style={styles.statusBadge}>
                <ActivityIndicator size="small" color={colors.brand} />
                <Text style={styles.statusText}>Connecting to kitchen API...</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.accountCard}>
          <View style={styles.accountHeader}>
            <View style={styles.iconCircle}>
              {isAuthenticated ? (
                <ShieldCheck size={20} color={colors.brand} />
              ) : (
                <UserIcon size={20} color={colors.brand} />
              )}
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>
                {initializing
                  ? 'Checking session...'
                  : isAuthenticated
                    ? `Welcome back, ${user?.name}`
                    : 'Member Account'}
              </Text>
              <Text style={styles.cardSubtitle}>
                {isAuthenticated
                  ? `${user?.email} · Role: ${user?.role}`
                  : 'Sign in or try Maya & Barnaby’s demo profile'}
              </Text>
            </View>
          </View>

          {isAuthenticated ? (
            <Pressable
              style={({ pressed }) => [styles.outlineButton, pressed && styles.pressed]}
              onPress={() => void logout()}
            >
              <LogOut size={16} color={colors.ink} />
              <Text style={styles.outlineButtonText}>Sign Out</Text>
            </Pressable>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryPressed]}
              onPress={() => router.push('/auth')}
            >
              <Text style={styles.primaryButtonText}>Open Sign In / Sign Up (Screen 1)</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.roadmapCard}>
          <Text style={styles.roadmapTitle}>Screen-by-Screen Migration Status</Text>
          <Text style={styles.roadmapItem}>• Step 1: Expo + TypeScript + SecureStore API client — Ready</Text>
          <Text style={styles.roadmapItem}>• Screen 1: Member Sign In / Registration — Ready</Text>
          <Text style={styles.roadmapItemMuted}>• Screen 2: Recipe Catalog & Nutrition Modal — Next</Text>
          <Text style={styles.roadmapItemMuted}>• Screen 3: Interactive Portion Builder — Planned</Text>
          <Text style={styles.roadmapItemMuted}>• Screen 4 & 5: Box Checkout & Subscription Portal — Planned</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 20,
    gap: 16,
  },
  flex: {
    flex: 1,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.brand,
  },
  headline: {
    marginTop: 8,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
    color: colors.ink,
  },
  copy: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  statusRow: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brand,
  },
  errorText: {
    fontSize: 13,
    color: colors.errorText,
  },
  accountCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 20,
    gap: 16,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  cardSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: colors.inkMuted,
  },
  primaryButton: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPressed: {
    backgroundColor: colors.brandDark,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  outlineButton: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pressed: {
    borderColor: colors.brand,
  },
  outlineButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  roadmapCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 14,
    padding: 18,
    gap: 6,
  },
  roadmapTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 4,
  },
  roadmapItem: {
    fontSize: 13,
    color: colors.brand,
    fontWeight: '600',
  },
  roadmapItemMuted: {
    fontSize: 13,
    color: colors.inkMuted,
  },
});
