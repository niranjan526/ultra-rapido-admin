import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { useAdmin } from '../../../context/AdminContext';
import { COLORS } from '../../../theme/tokens';
import type { RateCardConfig } from '../../../types/admin';

export default function PricingEngineScreen() {
  const { rateCards, updateRateCard, promos, togglePromo, addPromo } = useAdmin();

  const [draftRates, setDraftRates] = useState<Record<string, RateCardConfig>>({});
  const [promoCode, setPromoCode] = useState('');
  const [discountAmt, setDiscountAmt] = useState('40');
  const [minFare, setMinFare] = useState('120');

  const getRate = (card: RateCardConfig) => draftRates[card.vehicleType] ?? card;

  const setField = (
    vehicleType: RateCardConfig['vehicleType'],
    field: keyof Omit<RateCardConfig, 'vehicleType'>,
    rawValue: string
  ) => {
    const parsed = Number(rawValue);
    const base = draftRates[vehicleType] ?? rateCards.find((r) => r.vehicleType === vehicleType)!;
    setDraftRates((prev) => ({
      ...prev,
      [vehicleType]: { ...base, [field]: Number.isFinite(parsed) ? parsed : 0 },
    }));
  };

  const saveCard = (vehicleType: RateCardConfig['vehicleType']) => {
    const draft = draftRates[vehicleType];
    if (draft) {
      updateRateCard(vehicleType, {
        baseFare: draft.baseFare,
        perKmRate: draft.perKmRate,
        surgeMultiplier: draft.surgeMultiplier,
        passDiscountPct: draft.passDiscountPct,
      });
    }
  };

  const handleCreatePromo = () => {
    if (!promoCode.trim()) return;
    addPromo(promoCode.trim(), Number(discountAmt) || 20, Number(minFare) || 50);
    setPromoCode('');
  };

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Rate Cards &amp; Surge Engine</Text>
              <Text style={styles.subtitle}>Base fare, per-KM, surge &amp; pass discounts</Text>
            </View>
            <Ionicons name="speedometer-outline" size={18} color={COLORS.amberText} />
          </View>

          <View style={styles.list}>
            {rateCards.map((card) => {
              const current = getRate(card);
              return (
                <View key={card.vehicleType} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <Text style={styles.itemTitle}>{card.vehicleType}</Text>
                    <AppButton
                      label="Update"
                      variant="primary"
                      size="sm"
                      onPress={() => saveCard(card.vehicleType)}
                      icon={<Ionicons name="save-outline" size={12} color={COLORS.inkDark} />}
                    />
                  </View>

                  <View style={styles.twoCol}>
                    <AppInput
                      label="Base Fare (₹)"
                      value={String(current.baseFare)}
                      onChangeText={(v) => setField(card.vehicleType, 'baseFare', v)}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Per KM (₹)"
                      value={String(current.perKmRate)}
                      onChangeText={(v) => setField(card.vehicleType, 'perKmRate', v)}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Surge (x)"
                      value={String(current.surgeMultiplier)}
                      onChangeText={(v) => setField(card.vehicleType, 'surgeMultiplier', v)}
                      keyboardType="decimal-pad"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Pass Disc (%)"
                      value={String(current.passDiscountPct)}
                      onChangeText={(v) => setField(card.vehicleType, 'passDiscountPct', v)}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </AppCard>

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Promo Codes &amp; Campaigns</Text>
              <Text style={styles.subtitle}>Toggle or launch customer discounts</Text>
            </View>
            <Ionicons name="pricetag-outline" size={17} color={COLORS.amberText} />
          </View>

          <View style={styles.list}>
            {promos.map((promo) => (
              <View key={promo.id} style={styles.promoRow}>
                <View style={styles.flex1}>
                  <Text style={styles.itemTitle}>{promo.code}</Text>
                  <Text style={styles.subtitle}>
                    ₹{promo.discountAmount} off · Min ₹{promo.minFare} · {promo.usesCount} uses
                  </Text>
                </View>
                <View style={styles.switchWrap}>
                  <Switch
                    value={promo.active}
                    onValueChange={() => togglePromo(promo.id)}
                    trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                    thumbColor={COLORS.inkDark}
                  />
                  <Text style={styles.switchText}>{promo.active ? 'Active' : 'Off'}</Text>
                </View>
              </View>
            ))}
          </View>
        </AppCard>

        <AppCard>
          <View>
            <Text style={styles.title}>Create New Promo Code</Text>
            <Text style={styles.subtitle}>Push coupon codes to Customer checkout</Text>
          </View>

          <View style={styles.formStack}>
            <AppInput
              label="Coupon Code"
              value={promoCode}
              onChangeText={setPromoCode}
              placeholder="e.g. WEEKEND50"
              autoCapitalize="characters"
            />
            <View style={styles.twoCol}>
              <AppInput
                label="Discount (₹)"
                value={discountAmt}
                onChangeText={setDiscountAmt}
                keyboardType="numeric"
                containerStyle={styles.halfCol}
              />
              <AppInput
                label="Min Fare (₹)"
                value={minFare}
                onChangeText={setMinFare}
                keyboardType="numeric"
                containerStyle={styles.halfCol}
              />
            </View>
            <AppButton
              label="Publish Promo Code"
              variant="dark"
              onPress={handleCreatePromo}
              icon={<Ionicons name="add-circle-outline" size={16} color={COLORS.white} />}
            />
          </View>
        </AppCard>
      </ScrollView>
    </SuperAdminGuard>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22, gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  list: { gap: 10 },
  itemCard: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.white,
    gap: 10,
  },
  itemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  halfCol: { width: '47%', minWidth: 120, flexGrow: 1 },
  promoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchText: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
  formStack: { gap: 10 },
});
