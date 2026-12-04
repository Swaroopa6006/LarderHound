import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, ShoppingBag, Trash2 } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { usePlan } from '../../src/context/PlanContext';
import { api } from '../../src/lib/api';
import { colors } from '../../src/theme/colors';
import type { Order, ShippingAddress } from '../../src/types';

export default function BoxScreen() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const { boxItems, removeBoxItem, clearBoxItems } = usePlan();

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

  useEffect(() => {
    if (user?.name && !address.fullName) {
      setAddress((prev) => ({ ...prev, fullName: user.name }));
    }
  }, [user?.name, address.fullName]);

  const subtotal = boxItems.reduce((sum, item) => sum + item.calculation.boxPrice, 0);
  const shipping = boxItems.length === 0 ? 0 : subtotal >= 75 ? 0 : 8.5;
  const total = subtotal + shipping;

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      router.push('/auth');
      return;
    }

    if (
      !address.street.trim() ||
      !address.city.trim() ||
      !address.state.trim() ||
      !address.postalCode.trim() ||
      !address.phone.trim()
    ) {
      setError('Please complete all delivery address and phone fields.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const created: Order[] = [];
      for (const item of boxItems) {
        const res = await api.createSubscription({
          config: item.config,
          shippingAddress: {
            fullName: address.fullName.trim() || user?.name || 'Member',
            street: address.street.trim(),
            city: address.city.trim(),
            state: address.state.trim(),
            postalCode: address.postalCode.trim(),
            phone: address.phone.trim(),
          },
        });
        created.push(res.order);
      }
      setConfirmedOrders(created);
      clearBoxItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {confirmedOrders.length > 0 ? (
            <View style={styles.stack}>
              <View style={styles.successBanner}>
                <View style={styles.successHeader}>
                  <CheckCircle2 size={20} color={colors.brand} />
                  <Text style={styles.successTitle}>
                    Order #{confirmedOrders[0].orderNumber} Confirmed
                  </Text>
                </View>
                <Text style={styles.successBody}>
                  Your freshly cooked pouches are scheduled for cold-chain dispatch. Manage pause,
                  skip, or swap options anytime in Account.
                </Text>
              </View>

              {confirmedOrders.map((ord) => (
                <View key={ord._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>
                      {ord.dogName} ({ord.breed})
                    </Text>
                    <Text style={styles.itemPrice}>${ord.totalPrice.toFixed(2)}</Text>
                  </View>
                  <Text style={styles.itemMeta}>
                    {ord.pouchesCount} pouches · {ord.dailyGrams}g/day ·{' '}
                    {ord.recipeNames.join(', ')}
                  </Text>
                  <Text style={styles.itemMeta}>
                    Deliver to {ord.shippingAddress.street}, {ord.shippingAddress.city},{' '}
                    {ord.shippingAddress.state} {ord.shippingAddress.postalCode}
                  </Text>
                </View>
              ))}

              <Pressable
                style={styles.primaryButton}
                onPress={() => {
                  setConfirmedOrders([]);
                  router.push('/(tabs)/portal');
                }}
              >
                <Text style={styles.primaryButtonText}>View in Member Portal</Text>
              </Pressable>
            </View>
          ) : boxItems.length === 0 ? (
            <View style={styles.emptyCard}>
              <ShoppingBag size={36} color={colors.brand} />
              <Text style={styles.emptyTitle}>Your meal box is empty</Text>
              <Text style={styles.emptyBody}>
                Calculate your dog&apos;s exact gram portion in the Portion Builder and add a custom
                box.
              </Text>
              <Pressable
                style={styles.primaryButton}
                onPress={() => router.push('/(tabs)/builder')}
              >
                <Text style={styles.primaryButtonText}>Open Portion Builder</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.stack}>
              {boxItems.map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flex}>
                      <Text style={styles.itemTitle}>
                        {item.config.dogName}&apos;s{' '}
                        {item.config.planType === 'full' ? '100% Fresh' : '50% Topper'} Box
                      </Text>
                      <Text style={styles.itemMeta}>
                        {item.config.breed} · {item.calculation.dailyGrams}g/day ·{' '}
                        {item.calculation.cadenceLabel}
                      </Text>
                    </View>
                    <View style={styles.priceActions}>
                      <Text style={styles.itemPrice}>
                        ${item.calculation.boxPrice.toFixed(2)}
                      </Text>
                      <Pressable
                        onPress={() => removeBoxItem(item.id)}
                        style={styles.trashButton}
                        accessibilityLabel={`Remove ${item.config.dogName}'s box`}
                      >
                        <Trash2 size={16} color={colors.inkMuted} />
                      </Pressable>
                    </View>
                  </View>
                  <Text style={styles.recipesLine}>
                    Recipes: {item.calculation.selectedRecipes.map((r) => r.name).join(' · ')}
                  </Text>
                </View>
              ))}

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>DELIVERY ADDRESS</Text>
                <TextInput
                  style={styles.input}
                  value={address.fullName}
                  onChangeText={(t) => setAddress({ ...address, fullName: t })}
                  placeholder="Recipient Full Name"
                  placeholderTextColor={colors.inkSubtle}
                />
                <TextInput
                  style={styles.input}
                  value={address.street}
                  onChangeText={(t) => setAddress({ ...address, street: t })}
                  placeholder="Street Address"
                  placeholderTextColor={colors.inkSubtle}
                />
                <TextInput
                  style={styles.input}
                  value={address.city}
                  onChangeText={(t) => setAddress({ ...address, city: t })}
                  placeholder="City"
                  placeholderTextColor={colors.inkSubtle}
                />
                <View style={styles.twoCol}>
                  <TextInput
                    style={[styles.input, styles.flex]}
                    value={address.state}
                    onChangeText={(t) => setAddress({ ...address, state: t })}
                    placeholder="State (e.g. OR)"
                    placeholderTextColor={colors.inkSubtle}
                    autoCapitalize="characters"
                  />
                  <TextInput
                    style={[styles.input, styles.flex]}
                    value={address.postalCode}
                    onChangeText={(t) => setAddress({ ...address, postalCode: t })}
                    placeholder="ZIP Code"
                    placeholderTextColor={colors.inkSubtle}
                    keyboardType="numeric"
                  />
                </View>
                <TextInput
                  style={styles.input}
                  value={address.phone}
                  onChangeText={(t) => setAddress({ ...address, phone: t })}
                  placeholder="Phone (for cold-chain delivery SMS)"
                  placeholderTextColor={colors.inkSubtle}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.totalsCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.totalRowLabel}>Meal Box Subtotal</Text>
                  <Text style={styles.totalRowValue}>${subtotal.toFixed(2)}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.totalRowLabel}>Cold-Chain Shipping</Text>
                  <Text style={styles.totalRowValue}>
                    {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                  </Text>
                </View>
                <View style={[styles.rowBetween, styles.totalDivider]}>
                  <Text style={styles.grandTotalLabel}>Total Due Today</Text>
                  <Text style={styles.grandTotalValue}>${total.toFixed(2)}</Text>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.primaryPressed,
                    submitting && styles.disabled,
                  ]}
                  disabled={submitting}
                  onPress={() => void handleCheckout()}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {isAuthenticated
                        ? 'Start Fresh Subscription'
                        : 'Sign In & Start Subscription'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  container: { padding: 16 },
  stack: { gap: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 16,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  itemTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  itemMeta: { marginTop: 2, fontSize: 12, color: colors.inkMuted },
  priceActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemPrice: { fontSize: 15, fontWeight: '700', color: colors.ink },
  trashButton: { padding: 4 },
  recipesLine: { fontSize: 12, color: colors.inkMuted },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: colors.inkMuted },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  errorText: { fontSize: 13, color: colors.errorText },
  totalsCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 16,
    gap: 10,
  },
  totalRowLabel: { fontSize: 14, color: colors.inkMuted },
  totalRowValue: { fontSize: 14, fontWeight: '600', color: colors.ink },
  totalDivider: { borderTopWidth: 1, borderTopColor: colors.surfaceBorder, paddingTop: 10, marginTop: 2 },
  grandTotalLabel: { fontSize: 16, fontWeight: '700', color: colors.ink },
  grandTotalValue: { fontSize: 18, fontWeight: '700', color: colors.brand },
  primaryButton: {
    marginTop: 6,
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryPressed: { backgroundColor: colors.brandDark },
  disabled: { opacity: 0.65 },
  primaryButtonText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  emptyCard: {
    marginTop: 24,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  emptyBody: { fontSize: 14, color: colors.inkMuted, textAlign: 'center', lineHeight: 20 },
  successBanner: {
    backgroundColor: colors.brandTint,
    borderColor: colors.brand,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  successHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  successTitle: { fontSize: 15, fontWeight: '700', color: colors.brand },
  successBody: { fontSize: 13, color: colors.inkMuted, lineHeight: 19 },
});
