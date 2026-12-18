import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { canAdminAccessModule } from '../../services/dashboardApiService';
import { COLORS } from '../../theme/tokens';
import type { RateCardConfig } from '../../types/admin';

export default function AdminFaresScreen() {
  const { session, adminUsers, rateCards, updateRateCard, promos, togglePromo } = useAdmin();
  const [draftRates, setDraftRates] = useState<Record<string, RateCardConfig>>({});
  const [savedVehicle, setSavedVehicle] = useState<string | null>(null);

  if (!canAdminAccessModule(session, 'fares', adminUsers)) {
    return (
      <View style={styles.guardBox}>
        <AppCard>
          <Text style={styles.title}>Access Restricted</Text>
          <Text style={styles.subtitle}>
            Your Admin role does not have permission to edit Fare &amp; Surge Settings.
          </Text>
        </AppCard>
      </View>
    );
  }

  const getRate = (card: RateCardConfig) => draftRates[card.vehicleType] ?? card;

  const setField = (
    vehicleType: RateCardConfig['vehicleType'],
    field: keyof Omit<RateCardConfig, 'vehicleType' | 'zone' | 'peakWindow'>,
    rawValue: string
  ) => {
    const parsed = Number(rawValue);
    const base = draftRates[vehicleType] ?? rateCards.find((r) => r.vehicleType === vehicleType)!;
    setDraftRates((prev) => ({
      ...prev,
      [vehicleType]: { ...base, [field]: Number.isFinite(parsed) ? parsed : 0 },
    }));
  };

  const setZoneField = (vehicleType: RateCardConfig['vehicleType'], zone: string) => {
    const base = draftRates[vehicleType] ?? rateCards.find((r) => r.vehicleType === vehicleType)!;
    setDraftRates((prev) => ({
      ...prev,
      [vehicleType]: { ...base, zone },
    }));
  };

  const saveCard = (vehicleType: RateCardConfig['vehicleType']) => {
    const draft = draftRates[vehicleType];
    if (draft) {
      updateRateCard(vehicleType, {
        zone: draft.zone,
        baseFare: draft.baseFare,
        perKmRate: draft.perKmRate,
        perMinRate: draft.perMinRate,
        waitingChargePerMin: draft.waitingChargePerMin,
        minFare: draft.minFare,
        surgeMultiplier: draft.surgeMultiplier,
      });
      setSavedVehicle(vehicleType);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.policyBanner}>
        <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.textWarm} />
        <Text style={styles.policyText}>
          Business Rule: <Text style={styles.bold}>Pass rides never use surge pricing.</Text> Fixed
          pass pricing is locked at purchase; zone/time surge applies to normal rides only.
        </Text>
      </View>

      <AppCard>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text style={styles.title}>Fare &amp; Surge Settings</Text>
            <Text style={styles.subtitle}>
              Base fare, per-km, per-minute, waiting charge, minimum fare &amp; zone surge
            </Text>
          </View>
          <StatusBadge label="Zone Pricing" tone="yellow" />
        </View>

        {savedVehicle ? (
          <View style={styles.savedBanner}>
            <Text style={styles.savedText}>
              Updated rate card for {savedVehicle} (logged to audit trail).
            </Text>
          </View>
        ) : null}

        <View style={styles.list}>
          {rateCards.map((card) => {
            const current = getRate(card);
            return (
              <View key={card.vehicleType} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.itemTitle}>{card.vehicleType}</Text>
                    <Text style={styles.itemSub}>Peak: {card.peakWindow}</Text>
                  </View>
                  <AppButton
                    label="Save"
                    variant="primary"
                    size="sm"
                    onPress={() => saveCard(card.vehicleType)}
                    icon={<Ionicons name="save-outline" size={12} color={COLORS.inkDark} />}
                  />
                </View>

                <AppInput
                  label="Zone Pricing Tier"
                  value={current.zone}
                  onChangeText={(v) => setZoneField(card.vehicleType, v)}
                  autoCapitalize="words"
                />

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
                    label="Per Min (₹)"
                    value={String(current.perMinRate)}
                    onChangeText={(v) => setField(card.vehicleType, 'perMinRate', v)}
                    keyboardType="decimal-pad"
                    containerStyle={styles.halfCol}
                  />
                  <AppInput
                    label="Waiting / Min (₹)"
                    value={String(current.waitingChargePerMin)}
                    onChangeText={(v) => setField(card.vehicleType, 'waitingChargePerMin', v)}
                    keyboardType="decimal-pad"
                    containerStyle={styles.halfCol}
                  />
                  <AppInput
                    label="Minimum Fare (₹)"
                    value={String(current.minFare)}
                    onChangeText={(v) => setField(card.vehicleType, 'minFare', v)}
                    keyboardType="numeric"
                    containerStyle={styles.halfCol}
                  />
                  <AppInput
                    label="Surge Multiplier (x)"
                    value={String(current.surgeMultiplier)}
                    onChangeText={(v) => setField(card.vehicleType, 'surgeMultiplier', v)}
                    keyboardType="decimal-pad"
                    containerStyle={styles.halfCol}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.title}>Active Promo Codes</Text>
        <Text style={styles.subtitle}>Toggle promotional ride discounts</Text>
        <View style={styles.list}>
          {promos.map((promo) => (
            <View key={promo.id} style={styles.promoRow}>
              <View style={styles.flex1}>
                <Text style={styles.itemTitle}>{promo.code}</Text>
                <Text style={styles.itemSub}>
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
                <Text style={styles.switchText}>{promo.active ? 'Live' : 'Off'}</Text>
              </View>
            </View>
          ))}
        </View>
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  guardBox: { flex: 1, padding: 12, justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22, gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  policyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    backgroundColor: COLORS.warmTint,
  },
  policyText: { flex: 1, fontSize: 11, color: COLORS.textWarm, lineHeight: 16 },
  bold: { fontWeight: '700' },
  savedBanner: {
    padding: 9,
    borderRadius: 8,
    backgroundColor: COLORS.greenBg,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
  },
  savedText: { fontSize: 12, fontWeight: '600', color: COLORS.greenDark },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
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
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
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
});
