import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { FilterChips } from '../../../components/ui/FilterChips';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { COLORS } from '../../../theme/tokens';
import type { CommissionRule } from '../../../types/admin';

export default function SuperCommissionScreen() {
  const { commissionRules, rides, routePasses, distancePasses, updateCommissionRule, addCommissionRule } =
    useAdmin();
  const [drafts, setDrafts] = useState<
    Record<string, { pct: string; perRide: string; perKm: string }>
  >({});
  const [showAdd, setShowAdd] = useState(false);
  const [scope, setScope] = useState<CommissionRule['scope']>('City');
  const [target, setTarget] = useState('');
  const [pct, setPct] = useState('16');
  const [perRide, setPerRide] = useState('45');
  const [perKm, setPerKm] = useState('9');

  const grossRideRevenue = rides
    .filter((r) => r.status !== 'Cancelled')
    .reduce((s, r) => s + r.fare, 0);
  const avgCommissionPct =
    commissionRules.reduce((s, r) => s + r.commissionPct, 0) /
    Math.max(commissionRules.length, 1);
  const estimatedCommission = Math.round((grossRideRevenue * avgCommissionPct) / 100);
  const passRevenue =
    routePasses.reduce((s, p) => s + p.price, 0) +
    distancePasses.reduce((s, p) => s + p.price, 0);

  const handleSaveRule = (rule: CommissionRule) => {
    const d = drafts[rule.id];
    updateCommissionRule(rule.id, {
      commissionPct: Number(d?.pct ?? rule.commissionPct) || rule.commissionPct,
      passFixedPayoutPerRide:
        Number(d?.perRide ?? rule.passFixedPayoutPerRide) || rule.passFixedPayoutPerRide,
      passFixedPayoutPerKm:
        Number(d?.perKm ?? rule.passFixedPayoutPerKm) || rule.passFixedPayoutPerKm,
    });
  };

  const handleAddRule = () => {
    if (!target.trim()) return;
    addCommissionRule({
      scope,
      target: target.trim(),
      commissionPct: Number(pct) || 15,
      passFixedPayoutPerRide: Number(perRide) || 40,
      passFixedPayoutPerKm: Number(perKm) || 8,
    });
    setTarget('');
    setShowAdd(false);
  };

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Commission Collected</Text>
            <Text style={styles.kpiValue}>₹{estimatedCommission.toLocaleString()}</Text>
            <Text style={styles.itemSub}>Avg {avgCommissionPct.toFixed(1)}% platform cut</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Pass Pool Revenue</Text>
            <Text style={styles.kpiValue}>₹{passRevenue.toLocaleString()}</Text>
            <Text style={styles.itemSub}>Fixed pass driver payouts apply</Text>
          </View>
        </View>

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Commission &amp; Driver Payout Rules</Text>
              <Text style={styles.subtitle}>
                Global, city-wise &amp; ride-type commission + fixed per-ride/per-km pass payouts
              </Text>
            </View>
            <AppButton
              label={showAdd ? 'Close' : '+ Rule'}
              variant="primary"
              size="sm"
              onPress={() => setShowAdd((p) => !p)}
            />
          </View>

          {showAdd ? (
            <View style={styles.formBox}>
              <FilterChips
                options={['Global', 'City', 'Ride Type'] as const}
                selected={scope}
                onSelect={setScope}
              />
              <AppInput
                label="Target (City or Vehicle Category)"
                value={target}
                onChangeText={setTarget}
                placeholder="e.g. Bengaluru · Auto"
              />
              <View style={styles.twoCol}>
                <AppInput
                  label="Commission (%)"
                  value={pct}
                  onChangeText={setPct}
                  keyboardType="numeric"
                  containerStyle={styles.halfCol}
                />
                <AppInput
                  label="Pass / Ride (₹)"
                  value={perRide}
                  onChangeText={setPerRide}
                  keyboardType="numeric"
                  containerStyle={styles.halfCol}
                />
                <AppInput
                  label="Pass / KM (₹)"
                  value={perKm}
                  onChangeText={setPerKm}
                  keyboardType="decimal-pad"
                  containerStyle={styles.halfCol}
                />
              </View>
              <AppButton label="Save Commission Rule" variant="dark" onPress={handleAddRule} />
            </View>
          ) : null}

          <View style={styles.list}>
            {commissionRules.map((rule) => {
              const d = drafts[rule.id] ?? {
                pct: String(rule.commissionPct),
                perRide: String(rule.passFixedPayoutPerRide),
                perKm: String(rule.passFixedPayoutPerKm),
              };
              return (
                <View key={rule.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex1}>
                      <Text style={styles.itemTitle}>{rule.target}</Text>
                      <Text style={styles.itemSub}>
                        Updated {rule.updatedAt} by {rule.updatedBy}
                      </Text>
                    </View>
                    <StatusBadge
                      label={rule.scope}
                      tone={rule.scope === 'Global' ? 'yellow' : 'blue'}
                    />
                  </View>

                  <View style={styles.twoCol}>
                    <AppInput
                      label="Commission %"
                      value={d.pct}
                      onChangeText={(v) =>
                        setDrafts((p) => ({ ...p, [rule.id]: { ...d, pct: v } }))
                      }
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Pass / Ride (₹)"
                      value={d.perRide}
                      onChangeText={(v) =>
                        setDrafts((p) => ({ ...p, [rule.id]: { ...d, perRide: v } }))
                      }
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Pass / KM (₹)"
                      value={d.perKm}
                      onChangeText={(v) =>
                        setDrafts((p) => ({ ...p, [rule.id]: { ...d, perKm: v } }))
                      }
                      keyboardType="decimal-pad"
                      containerStyle={styles.halfCol}
                    />
                  </View>

                  <AppButton
                    label="Update Commission Rule"
                    variant="outline"
                    size="sm"
                    onPress={() => handleSaveRule(rule)}
                  />
                </View>
              );
            })}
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
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '47%',
    minWidth: 140,
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSubtle },
  kpiValue: { fontSize: 18, fontWeight: '700', color: COLORS.inkDark },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  formBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    backgroundColor: COLORS.warmTint,
    gap: 10,
  },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  halfCol: { width: '47%', minWidth: 120, flexGrow: 1 },
  list: { gap: 10 },
  itemCard: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.white,
    gap: 8,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
});
