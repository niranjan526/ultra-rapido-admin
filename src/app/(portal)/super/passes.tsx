import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { FilterChips } from '../../../components/ui/FilterChips';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { dashboardApiService } from '../../../services/dashboardApiService';
import { COLORS } from '../../../theme/tokens';
import type { PassPlanConfig } from '../../../types/admin';

type PassTab = 'catalog' | 'route' | 'distance';

export default function PassCatalogScreen() {
  const { passPlans, routePasses, distancePasses, passUsageHistory, updatePassPlan } = useAdmin();
  const [activeTab, setActiveTab] = useState<PassTab>('catalog');
  const [typeFilter, setTypeFilter] = useState<'All' | PassPlanConfig['passType']>('All');
  const [routeStatusFilter, setRouteStatusFilter] = useState<'All' | 'Active' | 'Expired'>('All');
  const [distanceStatusFilter, setDistanceStatusFilter] = useState<
    'All' | 'Active' | 'Exhausted' | 'Expired'
  >('All');
  const [editingPrice, setEditingPrice] = useState<Record<string, string>>({});

  const filteredPlans = passPlans.filter((p) => typeFilter === 'All' || p.passType === typeFilter);
  const filteredRoutePasses = routePasses.filter(
    (p) => routeStatusFilter === 'All' || p.status === routeStatusFilter
  );
  const filteredDistancePasses = distancePasses.filter(
    (p) => distanceStatusFilter === 'All' || p.status === distanceStatusFilter
  );

  const savePrice = (plan: PassPlanConfig) => {
    const raw = editingPrice[plan.id];
    const nextPrice = raw !== undefined ? Number(raw) : plan.price;
    if (Number.isFinite(nextPrice) && nextPrice > 0 && nextPrice !== plan.price) {
      updatePassPlan(plan.id, { price: nextPrice });
    }
  };

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {!dashboardApiService.isBackendConfigured ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Pass balances and usage records are displayed from local state. Connect
              /api/admin/passes/route, /api/admin/passes/distance, and /api/admin/passes/usage for
              live backend pass sync.
            </Text>
          </View>
        ) : null}

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Ultra Pass Management</Text>
              <Text style={styles.subtitle}>
                Catalog rules, Route Passes, Distance Pass km &amp; usage
              </Text>
            </View>
            <View style={styles.activePill}>
              <Ionicons name="ticket-outline" size={14} color={COLORS.textSubtle} />
              <Text style={styles.activeText}>
                {passPlans.filter((p) => p.active).length} active
              </Text>
            </View>
          </View>

          <FilterChips
            options={['catalog', 'route', 'distance'] as const}
            selected={activeTab}
            onSelect={setActiveTab}
            formatLabel={(tab) =>
              tab === 'catalog'
                ? `Plans (${passPlans.length})`
                : tab === 'route'
                ? `Route Passes (${routePasses.length})`
                : `Distance Passes (${distancePasses.length})`
            }
          />

          {activeTab === 'catalog' ? (
            <>
              <FilterChips
                options={['All', 'Route Pass', 'Distance Pass'] as const}
                selected={typeFilter}
                onSelect={setTypeFilter}
              />

              <View style={styles.list}>
                {filteredPlans.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>No pass plans match the selected filter.</Text>
                  </View>
                ) : null}
                {filteredPlans.map((plan) => {
                  const draftPrice = editingPrice[plan.id] ?? String(plan.price);
                  return (
                    <View key={plan.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <View style={styles.flex1}>
                          <Text style={styles.itemTitle}>
                            {plan.duration} · {plan.vehicleType}
                          </Text>
                          <Text style={styles.itemSub}>
                            {plan.ridePreference} (Max {plan.maxPassengers} pax)
                          </Text>
                        </View>
                        <StatusBadge
                          label={plan.passType}
                          tone={plan.passType === 'Route Pass' ? 'blue' : 'yellow'}
                        />
                      </View>

                      <View style={styles.kvRow}>
                        <Text style={styles.kvText}>
                          {plan.kmLimit ? `${plan.kmLimit} KM Quota` : 'Fixed Route Corridor'}
                        </Text>
                        <Text style={styles.kvText}>{plan.ridesLimit} rides</Text>
                      </View>

                      <View style={styles.fuelRow}>
                        <Ionicons name="flame-outline" size={13} color={COLORS.textSubtle} />
                        {plan.fuelTypes.map((fuel) => (
                          <StatusBadge key={fuel} label={fuel} tone="gray" />
                        ))}
                      </View>

                      <View style={styles.priceRow}>
                        <View style={styles.priceInputs}>
                          <TextInput
                            value={draftPrice}
                            onChangeText={(val) =>
                              setEditingPrice((prev) => ({ ...prev, [plan.id]: val }))
                            }
                            keyboardType="numeric"
                            style={styles.priceInput}
                            accessibilityLabel={`${plan.duration} ${plan.vehicleType} price`}
                          />
                          <AppButton
                            label="Save"
                            variant="outline"
                            size="sm"
                            onPress={() => savePrice(plan)}
                            icon={<Ionicons name="save-outline" size={12} color={COLORS.inkDark} />}
                          />
                        </View>

                        <View style={styles.switchRow}>
                          <Switch
                            value={plan.active}
                            onValueChange={() =>
                              updatePassPlan(plan.id, { active: !plan.active })
                            }
                            trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                            thumbColor={COLORS.inkDark}
                          />
                          <Text style={styles.switchLabel}>
                            {plan.active ? 'Live' : 'Paused'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          {activeTab === 'route' ? (
            <>
              <FilterChips
                options={['All', 'Active', 'Expired'] as const}
                selected={routeStatusFilter}
                onSelect={setRouteStatusFilter}
              />

              <View style={styles.list}>
                {filteredRoutePasses.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>No route passes match the selected filter.</Text>
                  </View>
                ) : null}
                {filteredRoutePasses.map((rp) => (
                  <View key={rp.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.flex1}>
                        <Text style={styles.itemTitle}>
                          {rp.id} · {rp.customerName}
                        </Text>
                        <Text style={styles.itemSub}>{rp.customerPhone}</Text>
                      </View>
                      <StatusBadge
                        label={rp.status}
                        tone={rp.status === 'Active' ? 'green' : 'gray'}
                      />
                    </View>
                    <Text style={styles.kvText}>
                      {rp.planName} · ₹{rp.price}
                    </Text>
                    <Text style={styles.itemSub}>
                      Corridor: {rp.routeCorridor} · {rp.validFrom} → {rp.validUntil}
                    </Text>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvText}>
                        Used: {rp.usedRides}/{rp.totalRides} rides
                      </Text>
                      <Text style={styles.kvText}>{rp.scheduledRides} scheduled</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {activeTab === 'distance' ? (
            <>
              <FilterChips
                options={['All', 'Active', 'Exhausted', 'Expired'] as const}
                selected={distanceStatusFilter}
                onSelect={setDistanceStatusFilter}
              />

              <View style={styles.list}>
                {filteredDistancePasses.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>No distance passes match the selected filter.</Text>
                  </View>
                ) : null}
                {filteredDistancePasses.map((dp) => {
                  const pct = Math.min(
                    100,
                    Math.round((dp.usedKm / Math.max(dp.totalKm, 1)) * 100)
                  );
                  return (
                    <View key={dp.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <View style={styles.flex1}>
                          <Text style={styles.itemTitle}>
                            {dp.id} · {dp.customerName}
                          </Text>
                          <Text style={styles.itemSub}>{dp.customerPhone}</Text>
                        </View>
                        <StatusBadge
                          label={dp.status}
                          tone={
                            dp.status === 'Active'
                              ? 'green'
                              : dp.status === 'Exhausted'
                              ? 'red'
                              : 'gray'
                          }
                        />
                      </View>

                      <Text style={styles.kvText}>
                        {dp.planName} · ₹{dp.price}
                      </Text>

                      <View style={styles.progressWrap}>
                        <Text style={styles.kmSummary}>
                          {dp.totalKm} km total · {dp.usedKm} km used ·{' '}
                          <Text
                            style={{
                              color: dp.remainingKm > 0 ? COLORS.greenDark : COLORS.red,
                            }}
                          >
                            {dp.remainingKm} km left
                          </Text>
                        </Text>
                        <View style={styles.progressTrack}>
                          <View style={[styles.progressFill, { width: `${pct}%` }]} />
                        </View>
                      </View>

                      <Text style={styles.itemSub}>
                        Valid: {dp.validFrom} → {dp.validUntil}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}
        </AppCard>

        {activeTab !== 'catalog' ? (
          <AppCard>
            <View>
              <Text style={styles.title}>
                {activeTab === 'route'
                  ? 'Route Pass Booking History'
                  : 'Distance Pass Usage History'}
              </Text>
              <Text style={styles.subtitle}>Customer pass redemptions</Text>
            </View>

            <View style={styles.list}>
              {passUsageHistory
                .filter((u) =>
                  activeTab === 'route'
                    ? u.passType === 'Route Pass'
                    : u.passType === 'Distance Pass'
                )
                .map((u) => (
                  <View key={u.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={[styles.kvText, styles.flex1]}>
                        <Text style={styles.bold}>
                          {u.passId} · {u.rideId}
                        </Text>
                      </Text>
                      <Text style={styles.itemSub}>{u.timestamp}</Text>
                    </View>
                    <Text style={styles.kvText}>{u.customerName}</Text>
                    <Text style={styles.itemSub}>
                      {u.routeSummary} · {u.kmUsed !== null ? `${u.kmUsed} km` : '1 pass ride'}
                    </Text>
                  </View>
                ))}
            </View>
          </AppCard>
        ) : null}
      </ScrollView>
    </SuperAdminGuard>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22, gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  banner: {
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    backgroundColor: COLORS.warmTint,
  },
  bannerText: { fontSize: 11, color: COLORS.textWarm, lineHeight: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  activePill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  activeText: { fontSize: 11, color: COLORS.textSubtle, fontWeight: '600' },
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
  itemTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
  kvRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  kvText: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark, flexShrink: 1 },
  bold: { fontWeight: '700' },
  fuelRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.textSubtle, fontWeight: '500' },
  priceInputs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  priceInput: {
    width: 78,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    fontSize: 13,
    color: COLORS.inkDark,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchLabel: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
  progressWrap: { gap: 4 },
  kmSummary: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceGray,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.blue, borderRadius: 999 },
});
