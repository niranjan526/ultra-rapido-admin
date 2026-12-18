import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { FilterChips } from '../../components/ui/FilterChips';
import { InFrameModal } from '../../components/ui/InFrameModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import { canAdminAccessModule, dashboardApiService } from '../../services/dashboardApiService';
import { COLORS } from '../../theme/tokens';
import type {
  PassPlanConfig,
  PassLifecycleStatus,
  PurchasedDistancePass,
  PurchasedRoutePass,
  VehicleCategory,
} from '../../types/admin';

type PassModuleTab = 'plans' | 'routes' | 'subscribers' | 'monitor';

const SUBSCRIBER_FILTERS: readonly ('All' | PassLifecycleStatus)[] = [
  'All',
  'Active',
  'Expired',
  'Exhausted',
  'Refunded',
];

export default function AdminPassesScreen() {
  const {
    session,
    adminUsers,
    captains,
    rides,
    passPlans,
    passRoutes,
    routePasses,
    distancePasses,
    passUsageHistory,
    passRequests,
    substituteEvents,
    createPassPlan,
    updatePassPlan,
    addPassRoute,
    togglePassRoute,
    extendPassValidity,
    addBonusPassAllowance,
    cancelAndRefundPass,
    assignFixedDriverToPass,
    updateRoutePassSchedule,
    toggleDistanceOverrunPolicy,
    assignSubstituteForEvent,
    updatePassRequestStatus,
  } = useAdmin();
  const { confirmAction } = useNotifications();

  const [tab, setTab] = useState<PassModuleTab>('plans');
  const [planTypeFilter, setPlanTypeFilter] = useState<'All' | PassPlanConfig['passType']>('All');
  const [subFilter, setSubFilter] = useState<'All' | PassLifecycleStatus>('All');
  const [subSearch, setSubSearch] = useState('');
  const [reportCityFilter, setReportCityFilter] = useState<'All Cities' | 'Hyderabad' | 'Visakhapatnam'>('All Cities');

  // Create Plan form state
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planName, setPlanName] = useState('');
  const [planDuration, setPlanDuration] = useState<PassPlanConfig['duration']>('Weekly');
  const [planType, setPlanType] = useState<PassPlanConfig['passType']>('Route Pass');
  const [planVehicle, setPlanVehicle] = useState<VehicleCategory>('Auto');
  const [planPrice, setPlanPrice] = useState('399');
  const [planValidity, setPlanValidity] = useState('7');
  const [planRideLimit, setPlanRideLimit] = useState('14');
  const [planKmLimit, setPlanKmLimit] = useState('100');
  const [planMaxRideKm, setPlanMaxRideKm] = useState('12');
  const [planDailyCap, setPlanDailyCap] = useState('2');
  const [planZone, setPlanZone] = useState('Hyderabad');
  const [editingPrice, setEditingPrice] = useState<Record<string, string>>({});

  // Create Route form state
  const [showRouteForm, setShowRouteForm] = useState(false);
  const [pointA, setPointA] = useState('');
  const [pointB, setPointB] = useState('');
  const [distanceKm, setDistanceKm] = useState('8.5');
  const [radiusKm, setRadiusKm] = useState('1.5');
  const [routeCity, setRouteCity] = useState('Hyderabad');

  // Subscriber inspection & schedule/driver edit modal
  const [selectedRoutePassId, setSelectedRoutePassId] = useState<string | null>(null);
  const [selectedDistPassId, setSelectedDistPassId] = useState<string | null>(null);
  const [draftPickup, setDraftPickup] = useState('');
  const [draftDrop, setDraftDrop] = useState('');
  const [draftWindow, setDraftWindow] =
    useState<PurchasedRoutePass['scheduleWindow']>('Morning + Evening');

  // 30-second countdown tick display
  const [tickNow, setTickNow] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTickNow((prev) => (prev + 1) % 30), 1000);
    return () => clearInterval(id);
  }, []);

  if (!canAdminAccessModule(session, 'passes', adminUsers)) {
    return (
      <View style={styles.guardBox}>
        <AppCard>
          <Text style={styles.title}>Access Restricted</Text>
          <Text style={styles.subtitle}>
            Your Admin permission scope does not include Pass Management.
          </Text>
        </AppCard>
      </View>
    );
  }

  const activeRoutePass: PurchasedRoutePass | null = selectedRoutePassId
    ? routePasses.find((p) => p.id === selectedRoutePassId) ?? null
    : null;
  const activeDistPass: PurchasedDistancePass | null = selectedDistPassId
    ? distancePasses.find((p) => p.id === selectedDistPassId) ?? null
    : null;

  const openRoutePassModal = (rp: PurchasedRoutePass) => {
    setSelectedDistPassId(null);
    setSelectedRoutePassId(rp.id);
    setDraftPickup(rp.pickupLocation);
    setDraftDrop(rp.dropLocation);
    setDraftWindow(rp.scheduleWindow);
  };

  const approvedCaptains = captains.filter((c) => c.kycStatus === 'Approved');

  const filteredPlans = passPlans.filter(
    (p) => planTypeFilter === 'All' || p.passType === planTypeFilter
  );

  const q = subSearch.trim().toLowerCase();
  const filteredRoutePasses = routePasses.filter((rp) => {
    const matchesStatus = subFilter === 'All' || rp.status === subFilter;
    const matchesQuery =
      !q ||
      rp.id.toLowerCase().includes(q) ||
      rp.customerName.toLowerCase().includes(q) ||
      rp.routeCorridor.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredDistancePasses = distancePasses.filter((dp) => {
    const matchesStatus = subFilter === 'All' || dp.status === subFilter;
    const matchesQuery =
      !q ||
      dp.id.toLowerCase().includes(q) ||
      dp.customerName.toLowerCase().includes(q) ||
      dp.planName.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  // Pass Reports metrics
  const scopedRoute = routePasses.filter(
    (p) => reportCityFilter === 'All Cities' || p.city === reportCityFilter
  );
  const scopedDist = distancePasses.filter(
    (p) => reportCityFilter === 'All Cities' || p.city === reportCityFilter
  );
  const totalPassRevenue =
    scopedRoute.reduce((s, p) => s + p.price, 0) +
    scopedDist.reduce((s, p) => s + p.price, 0);
  const normalRideRevenue = rides
    .filter((r) => !r.passApplied && r.status !== 'Cancelled')
    .reduce((s, r) => s + r.fare, 0);
  const expiredUnusedCount =
    scopedRoute.filter((p) => p.status === 'Expired' && p.usedRides < p.totalRides).length +
    scopedDist.filter((p) => p.status === 'Expired' && p.remainingKm > 0).length;
  const totalPenalties = substituteEvents
    .filter((e) => e.penaltyApplied)
    .reduce((s, e) => s + e.penaltyAmount, 0);

  const handleCreatePlan = () => {
    if (!planName.trim()) return;
    createPassPlan({
      name: planName.trim(),
      duration: planDuration,
      passType: planType,
      ridePreference: planType === 'Distance Pass' ? 'Shared Ride' : 'Self Ride',
      vehicleType: planVehicle,
      price: Math.max(1, Number(planPrice) || 399),
      validityDays: Math.max(1, Number(planValidity) || 7),
      kmLimit: planType === 'Distance Pass' ? Math.max(10, Number(planKmLimit) || 100) : null,
      ridesLimit: Math.max(1, Number(planRideLimit) || 14),
      maxDistancePerRideKm: Math.max(2, Number(planMaxRideKm) || 12),
      dailyRideCap: Math.max(1, Number(planDailyCap) || 2),
      zone: planZone.trim() || 'Hyderabad',
      maxPassengers: planVehicle === 'Car' ? 4 : 1,
      fuelTypes: ['Petrol', 'Electric'],
      active: true,
    });
    setPlanName('');
    setShowPlanForm(false);
  };

  const handleCreateRoute = () => {
    if (!pointA.trim() || !pointB.trim()) return;
    addPassRoute({
      pointA: pointA.trim(),
      pointB: pointB.trim(),
      pointACoords: '17.44°N, 78.35°E (Selected)',
      pointBCoords: '17.45°N, 78.39°E (Selected)',
      radiusKm: Number(radiusKm) || 1.5,
      distanceKm: Number(distanceKm) || 6.5,
      city: routeCity.trim() || 'Hyderabad',
      linkedPlanIds: passPlans.slice(0, 2).map((p) => p.id),
      active: true,
    });
    setPointA('');
    setPointB('');
    setShowRouteForm(false);
  };

  const confirmPassRefund = (
    id: string,
    kind: 'Route Pass' | 'Distance Pass',
    mode: 'full' | 'pro-rata'
  ) => {
    confirmAction({
      title: `Cancel & Issue ${mode === 'full' ? 'Full' : 'Pro-Rata'} Refund?`,
      message: `Cancel ${kind} ${id} and issue a ${mode} refund to the customer's Ultra Wallet?`,
      confirmLabel: 'Confirm Refund',
      tone: 'danger',
      onConfirm: () => cancelAndRefundPass(id, kind, mode),
    });
  };

  const statusTone = (status: PassLifecycleStatus) => {
    if (status === 'Active') return 'green';
    if (status === 'PENDING_PAYMENT') return 'yellow';
    if (status === 'Exhausted' || status === 'Cancelled' || status === 'Refunded') return 'red';
    return 'gray';
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {!dashboardApiService.isBackendConfigured ? (
          <View style={styles.banner}>
            <Ionicons name="information-circle-outline" size={15} color={COLORS.textWarm} />
            <Text style={styles.bannerText}>
              Local Pass Store active. Backend sync uses /admin/pass-plans/, /admin/pass-routes/,
              /admin/pass-subscribers/, and Kafka pass.* events when EXPO_PUBLIC_API_BASE_URL is configured.
            </Text>
          </View>
        ) : null}

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Ultra Pass Management</Text>
              <Text style={styles.subtitle}>
                Weekly, Monthly &amp; Distance plans, Point A↔B routes, subscribers &amp; 30s dispatch
              </Text>
            </View>
            <StatusBadge
              label={`${passPlans.filter((p) => p.active).length} Live`}
              tone="yellow"
            />
          </View>

          <FilterChips
            options={['plans', 'routes', 'subscribers', 'monitor'] as const}
            selected={tab}
            onSelect={setTab}
            formatLabel={(t) =>
              t === 'plans'
                ? 'Pass Plans'
                : t === 'routes'
                ? 'Routes'
                : t === 'subscribers'
                ? 'Subscribers'
                : '30s Dispatch & Reports'
            }
          />

          {tab === 'plans' ? (
            <>
              <View style={styles.subHeaderRow}>
                <FilterChips
                  options={['All', 'Route Pass', 'Distance Pass'] as const}
                  selected={planTypeFilter}
                  onSelect={setPlanTypeFilter}
                />
                <AppButton
                  label={showPlanForm ? 'Close Form' : '+ Create Plan'}
                  variant="primary"
                  size="sm"
                  onPress={() => setShowPlanForm((prev) => !prev)}
                />
              </View>

              {showPlanForm ? (
                <View style={styles.formCard}>
                  <Text style={styles.sectionTitle}>Create New Pass Plan</Text>
                  <AppInput
                    label="Plan Name"
                    value={planName}
                    onChangeText={setPlanName}
                    placeholder="e.g. Monthly Pro Commuter"
                    autoCapitalize="words"
                  />
                  <FilterChips
                    options={['Weekly', 'Monthly', 'Daily'] as const}
                    selected={planDuration}
                    onSelect={setPlanDuration}
                  />
                  <FilterChips
                    options={['Route Pass', 'Distance Pass'] as const}
                    selected={planType}
                    onSelect={setPlanType}
                  />
                  <FilterChips
                    options={['Auto', 'Bike', 'Car', 'Maxi Cab'] as const}
                    selected={planVehicle as 'Auto' | 'Bike' | 'Car' | 'Maxi Cab'}
                    onSelect={(v) => setPlanVehicle(v)}
                  />
                  <View style={styles.twoCol}>
                    <AppInput
                      label="Price (₹)"
                      value={planPrice}
                      onChangeText={setPlanPrice}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Validity (Days)"
                      value={planValidity}
                      onChangeText={setPlanValidity}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    {planType === 'Distance Pass' ? (
                      <AppInput
                        label="Distance (KM)"
                        value={planKmLimit}
                        onChangeText={setPlanKmLimit}
                        keyboardType="numeric"
                        containerStyle={styles.halfCol}
                      />
                    ) : (
                      <AppInput
                        label="Ride Limit"
                        value={planRideLimit}
                        onChangeText={setPlanRideLimit}
                        keyboardType="numeric"
                        containerStyle={styles.halfCol}
                      />
                    )}
                    <AppInput
                      label="Max KM / Ride"
                      value={planMaxRideKm}
                      onChangeText={setPlanMaxRideKm}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Daily Ride Cap"
                      value={planDailyCap}
                      onChangeText={setPlanDailyCap}
                      keyboardType="numeric"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="City / Zone"
                      value={planZone}
                      onChangeText={setPlanZone}
                      autoCapitalize="words"
                      containerStyle={styles.halfCol}
                    />
                  </View>
                  <AppButton label="Save Pass Plan" variant="dark" onPress={handleCreatePlan} />
                </View>
              ) : null}

              <View style={styles.list}>
                {filteredPlans.map((plan) => {
                  const draft = editingPrice[plan.id] ?? String(plan.price);
                  return (
                    <View key={plan.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <View style={styles.flex1}>
                          <Text style={styles.itemTitle}>{plan.name}</Text>
                          <Text style={styles.itemSub}>
                            {plan.duration} · {plan.vehicleType} · {plan.zone}
                          </Text>
                        </View>
                        <StatusBadge
                          label={plan.passType}
                          tone={plan.passType === 'Route Pass' ? 'blue' : 'yellow'}
                        />
                      </View>
                      <View style={styles.kvRow}>
                        <Text style={styles.kvText}>
                          {plan.kmLimit ? `${plan.kmLimit} km pool` : `${plan.ridesLimit} rides`} ·{' '}
                          {plan.validityDays} days
                        </Text>
                        <Text style={styles.itemSub}>
                          Max {plan.maxDistancePerRideKm ?? 15} km/ride · Cap {plan.dailyRideCap ?? 2}/day
                        </Text>
                      </View>
                      <Text style={styles.itemSub}>
                        Surge-free fixed pricing enforced at purchase
                      </Text>
                      <View style={styles.priceRow}>
                        <View style={styles.priceInputs}>
                          <TextInput
                            value={draft}
                            onChangeText={(v) =>
                              setEditingPrice((prev) => ({ ...prev, [plan.id]: v }))
                            }
                            keyboardType="numeric"
                            style={styles.priceInput}
                            accessibilityLabel={`${plan.name} price`}
                          />
                          <AppButton
                            label="Save ₹"
                            variant="outline"
                            size="sm"
                            onPress={() => {
                              const next = Number(draft);
                              if (Number.isFinite(next) && next > 0) {
                                updatePassPlan(plan.id, { price: next });
                              }
                            }}
                          />
                        </View>
                        <View style={styles.switchRow}>
                          <Switch
                            value={plan.active}
                            onValueChange={() => updatePassPlan(plan.id, { active: !plan.active })}
                            trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                            thumbColor={COLORS.inkDark}
                          />
                          <Text style={styles.switchLabel}>
                            {plan.active ? 'Active' : 'Off'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          {tab === 'routes' ? (
            <>
              <View style={styles.subHeaderRow}>
                <Text style={styles.subtitle}>
                  Eligible Point A ↔ Point B pass corridors
                </Text>
                <AppButton
                  label={showRouteForm ? 'Close' : '+ Add Route'}
                  variant="primary"
                  size="sm"
                  onPress={() => setShowRouteForm((prev) => !prev)}
                />
              </View>

              {showRouteForm ? (
                <View style={styles.formCard}>
                  <Text style={styles.sectionTitle}>Define Point A → Point B Route</Text>
                  <AppInput
                    label="Point A (Start Stop / Pin)"
                    value={pointA}
                    onChangeText={setPointA}
                    placeholder="e.g. Madhapur Metro"
                    autoCapitalize="words"
                  />
                  <AppInput
                    label="Point B (End Stop / Pin)"
                    value={pointB}
                    onChangeText={setPointB}
                    placeholder="e.g. Financial District"
                    autoCapitalize="words"
                  />
                  <View style={styles.twoCol}>
                    <AppInput
                      label="Distance (KM)"
                      value={distanceKm}
                      onChangeText={setDistanceKm}
                      keyboardType="decimal-pad"
                      containerStyle={styles.halfCol}
                    />
                    <AppInput
                      label="Geo Radius (KM)"
                      value={radiusKm}
                      onChangeText={setRadiusKm}
                      keyboardType="decimal-pad"
                      containerStyle={styles.halfCol}
                    />
                  </View>
                  <AppInput
                    label="City"
                    value={routeCity}
                    onChangeText={setRouteCity}
                    autoCapitalize="words"
                  />
                  <AppButton label="Create Eligible Route" variant="dark" onPress={handleCreateRoute} />
                </View>
              ) : null}

              <View style={styles.list}>
                {passRoutes.map((rt) => (
                  <View key={rt.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.flex1}>
                        <Text style={styles.itemTitle}>
                          {rt.id} · {rt.pointA} ↔ {rt.pointB}
                        </Text>
                        <Text style={styles.itemSub}>
                          {rt.city} · {rt.distanceKm} km · ±{rt.radiusKm} km pickup radius
                        </Text>
                      </View>
                      <StatusBadge
                        label={rt.active ? 'Active' : 'Paused'}
                        tone={rt.active ? 'green' : 'gray'}
                      />
                    </View>
                    <Text style={styles.itemSub}>
                      Pins: {rt.pointACoords} → {rt.pointBCoords}
                    </Text>
                    <View style={styles.actionsRow}>
                      <AppButton
                        label={rt.active ? 'Disable Route' : 'Enable Route'}
                        variant="outline"
                        size="sm"
                        onPress={() => togglePassRoute(rt.id)}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {tab === 'subscribers' ? (
            <>
              <AppInput
                value={subSearch}
                onChangeText={setSubSearch}
                placeholder="Search subscriber, pass ID, route..."
              />
              <FilterChips
                options={SUBSCRIBER_FILTERS}
                selected={subFilter}
                onSelect={setSubFilter}
              />

              <Text style={styles.sectionTitle}>Route Pass Subscribers ({filteredRoutePasses.length})</Text>
              <View style={styles.list}>
                {filteredRoutePasses.map((rp) => (
                  <View key={rp.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.flex1}>
                        <Text style={styles.itemTitle}>
                          {rp.id} · {rp.customerName}
                        </Text>
                        <Text style={styles.itemSub}>
                          {rp.planName} · {rp.routeId} ({rp.routeCorridor})
                        </Text>
                      </View>
                      <StatusBadge label={rp.status} tone={statusTone(rp.status)} />
                    </View>

                    <View style={styles.kvRow}>
                      <Text style={styles.kvText}>
                        {rp.usedRides}/{rp.totalRides} rides · Expires {rp.validUntil}
                      </Text>
                      <Text style={styles.itemSub}>
                        Fixed: {rp.fixedDriverName ?? 'Unassigned'}
                      </Text>
                    </View>
                    <Text style={styles.itemSub}>
                      Schedule: {rp.scheduleWindow} · {rp.pickupLocation} → {rp.dropLocation}
                    </Text>

                    <View style={styles.actionsRow}>
                      <AppButton
                        label="Manage / Schedule"
                        variant="primary"
                        size="sm"
                        onPress={() => openRoutePassModal(rp)}
                      />
                      <AppButton
                        label="+7 Days"
                        variant="outline"
                        size="sm"
                        onPress={() => extendPassValidity(rp.id, 'Route Pass', 7)}
                      />
                      <AppButton
                        label="+4 Rides"
                        variant="outline"
                        size="sm"
                        onPress={() => addBonusPassAllowance(rp.id, 'Route Pass', 4)}
                      />
                      {rp.status !== 'Refunded' && rp.status !== 'Cancelled' ? (
                        <AppButton
                          label="Refund"
                          variant="danger"
                          size="sm"
                          onPress={() => confirmPassRefund(rp.id, 'Route Pass', 'pro-rata')}
                        />
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>
                Distance Pass Subscribers ({filteredDistancePasses.length})
              </Text>
              <View style={styles.list}>
                {filteredDistancePasses.map((dp) => {
                  const pct = Math.min(100, Math.round((dp.usedKm / Math.max(dp.totalKm, 1)) * 100));
                  return (
                    <View key={dp.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <View style={styles.flex1}>
                          <Text style={styles.itemTitle}>
                            {dp.id} · {dp.customerName}
                          </Text>
                          <Text style={styles.itemSub}>
                            {dp.planName} · Route {dp.routeId} · Fixed: {dp.fixedDriverName ?? 'Auto'}
                          </Text>
                        </View>
                        <StatusBadge label={dp.status} tone={statusTone(dp.status)} />
                      </View>
                      <Text style={styles.kvText}>
                        {dp.usedKm}/{dp.totalKm} km used ·{' '}
                        <Text style={{ color: dp.remainingKm > 0 ? COLORS.greenDark : COLORS.red }}>
                          {dp.remainingKm} km remaining
                        </Text>
                      </Text>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${pct}%` }]} />
                      </View>
                      <View style={styles.switchRow}>
                        <Text style={styles.itemSub}>
                          Allow top-up if ride exceeds remaining km:
                        </Text>
                        <Switch
                          value={dp.allowOverrunTopUp}
                          onValueChange={() => toggleDistanceOverrunPolicy(dp.id)}
                          trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                          thumbColor={COLORS.inkDark}
                        />
                      </View>
                      <View style={styles.actionsRow}>
                        <AppButton
                          label="Details & Usage"
                          variant="outline"
                          size="sm"
                          onPress={() => {
                            setSelectedRoutePassId(null);
                            setSelectedDistPassId(dp.id);
                          }}
                        />
                        <AppButton
                          label="+15 KM"
                          variant="outline"
                          size="sm"
                          onPress={() => addBonusPassAllowance(dp.id, 'Distance Pass', 15)}
                        />
                        <AppButton
                          label="+14 Days"
                          variant="outline"
                          size="sm"
                          onPress={() => extendPassValidity(dp.id, 'Distance Pass', 14)}
                        />
                        {dp.status !== 'Refunded' ? (
                          <AppButton
                            label="Refund"
                            variant="danger"
                            size="sm"
                            onPress={() => confirmPassRefund(dp.id, 'Distance Pass', 'full')}
                          />
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          {tab === 'monitor' ? (
            <>
              <Text style={styles.sectionTitle}>
                30-Second Pass Request Expiry &amp; OTP Verification
              </Text>
              <View style={styles.list}>
                {passRequests.map((req) => {
                  const liveRemaining =
                    req.requestStatus === 'Awaiting Rider' || req.requestStatus === 'Reassigned'
                      ? Math.max(0, req.ttlSecondsRemaining - (tickNow % 12))
                      : 0;
                  return (
                    <View key={req.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <View style={styles.flex1}>
                          <Text style={styles.itemTitle}>
                            {req.passId} · {req.customerName} ({req.scheduleSlot} {req.scheduledTime})
                          </Text>
                          <Text style={styles.itemSub}>
                            {req.pickup} → {req.drop}
                          </Text>
                        </View>
                        <StatusBadge
                          label={
                            liveRemaining > 0
                              ? `${req.requestStatus} (${liveRemaining}s)`
                              : req.requestStatus
                          }
                          tone={
                            req.requestStatus === 'Accepted'
                              ? 'green'
                              : req.requestStatus === 'Expired'
                              ? 'red'
                              : 'yellow'
                          }
                        />
                      </View>

                      <View style={styles.kvRow}>
                        <Text style={styles.kvText}>Captain: {req.assignedCaptain}</Text>
                        <StatusBadge
                          label={`OTP ${req.rideOtp} · ${req.otpStatus}`}
                          tone={req.otpStatus === 'Verified' ? 'green' : 'blue'}
                        />
                      </View>

                      <View style={styles.historyBox}>
                        <Text style={styles.detailLabel}>REASSIGNMENT HISTORY</Text>
                        {req.reassignmentHistory.map((h, i) => (
                          <Text key={i} style={styles.itemSub}>
                            • {h}
                          </Text>
                        ))}
                      </View>

                      <View style={styles.actionsRow}>
                        {req.requestStatus !== 'Accepted' ? (
                          <AppButton
                            label="Mark Accepted"
                            variant="success"
                            size="sm"
                            onPress={() => updatePassRequestStatus(req.id, 'accept')}
                          />
                        ) : null}
                        <AppButton
                          label="Reassign (30s)"
                          variant="primary"
                          size="sm"
                          onPress={() =>
                            updatePassRequestStatus(
                              req.id,
                              'reassign',
                              approvedCaptains[1]?.name ?? 'Rahul Sharma'
                            )
                          }
                        />
                        {req.requestStatus !== 'Expired' ? (
                          <AppButton
                            label="Expire 30s"
                            variant="danger"
                            size="sm"
                            onPress={() => updatePassRequestStatus(req.id, 'expire')}
                          />
                        ) : null}
                        {req.otpStatus !== 'Verified' ? (
                          <AppButton
                            label="Verify OTP"
                            variant="outline"
                            size="sm"
                            onPress={() => updatePassRequestStatus(req.id, 'verify_otp')}
                          />
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>

              <Text style={styles.sectionTitle}>
                Substitute Driver Events &amp; Fixed-Driver Penalties
              </Text>
              <View style={styles.list}>
                {substituteEvents.map((evt) => (
                  <View key={evt.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.flex1}>
                        <Text style={styles.itemTitle}>
                          {evt.date} · {evt.customerName} ({evt.routeId})
                        </Text>
                        <Text style={styles.itemSub}>
                          Fixed: {evt.fixedDriverName} → Sub: {evt.substituteDriverName}
                        </Text>
                      </View>
                      <StatusBadge
                        label={evt.accepted}
                        tone={evt.accepted === 'Active' ? 'green' : 'yellow'}
                      />
                    </View>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvText}>Penalty on Fixed Driver: ₹{evt.penaltyAmount}</Text>
                      <StatusBadge
                        label={evt.penaltyApplied ? 'Penalty Deducted' : 'Pending Deduction'}
                        tone={evt.penaltyApplied ? 'red' : 'gray'}
                      />
                    </View>
                    {!evt.penaltyApplied ? (
                      <View style={styles.actionsRow}>
                        <AppButton
                          label="Confirm Sub & Deduct ₹50"
                          variant="danger"
                          size="sm"
                          onPress={() =>
                            confirmAction({
                              title: 'Assign Substitute & Deduct Penalty?',
                              message: `Confirm substitute ${evt.substituteDriverName} and deduct ₹${evt.penaltyAmount} from ${evt.fixedDriverName}'s statement?`,
                              confirmLabel: 'Confirm & Deduct',
                              tone: 'danger',
                              onConfirm: () =>
                                assignSubstituteForEvent(evt.id, evt.substituteDriverName, 50),
                            })
                          }
                        />
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Pass Reports &amp; Sales Breakdown</Text>
              <FilterChips
                options={['All Cities', 'Hyderabad', 'Visakhapatnam'] as const}
                selected={reportCityFilter}
                onSelect={setReportCityFilter}
              />
              <View style={styles.reportGrid}>
                <View style={styles.reportCell}>
                  <Text style={styles.detailLabel}>PASSES SOLD</Text>
                  <Text style={styles.reportValue}>{scopedRoute.length + scopedDist.length}</Text>
                  <Text style={styles.itemSub}>
                    {scopedRoute.filter((r) => r.planDuration === 'Weekly').length} Weekly ·{' '}
                    {scopedRoute.filter((r) => r.planDuration === 'Monthly').length} Monthly ·{' '}
                    {scopedDist.length} Distance
                  </Text>
                </View>
                <View style={styles.reportCell}>
                  <Text style={styles.detailLabel}>PASS VS NORMAL</Text>
                  <Text style={styles.reportValue}>
                    ₹{totalPassRevenue.toLocaleString()} / ₹{normalRideRevenue.toLocaleString()}
                  </Text>
                  <Text style={styles.itemSub}>Pass revenue vs normal rides</Text>
                </View>
                <View style={styles.reportCell}>
                  <Text style={styles.detailLabel}>EXPIRED UNUSED</Text>
                  <Text style={styles.reportValue}>{expiredUnusedCount}</Text>
                  <Text style={styles.itemSub}>2-day expiry reminder job</Text>
                </View>
                <View style={styles.reportCell}>
                  <Text style={styles.detailLabel}>SUB EVENTS / PENALTIES</Text>
                  <Text style={styles.reportValue}>
                    {substituteEvents.length} / ₹{totalPenalties}
                  </Text>
                  <Text style={styles.itemSub}>Top route: R-01 Gachibowli↔Hitech</Text>
                </View>
              </View>
            </>
          ) : null}
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={Boolean(activeRoutePass || activeDistPass)}
        onClose={() => {
          setSelectedRoutePassId(null);
          setSelectedDistPassId(null);
        }}
        variant="center"
        testID="pass-subscriber-modal"
      >
        {activeRoutePass ? (
          <>
            <View style={styles.modalHeader}>
              <View style={styles.flex1}>
                <Text style={styles.modalTitle}>
                  {activeRoutePass.id} · {activeRoutePass.customerName}
                </Text>
                <Text style={styles.subtitle}>
                  {activeRoutePass.planName} · {activeRoutePass.routeCorridor}
                </Text>
              </View>
              <AppButton
                label="Close"
                variant="outline"
                size="sm"
                onPress={() => setSelectedRoutePassId(null)}
              />
            </View>

            <Text style={styles.sectionTitle}>Morning / Evening Schedule &amp; Pickup/Drop</Text>
            <FilterChips
              options={['Morning (08:30)', 'Evening (18:30)', 'Morning + Evening'] as const}
              selected={draftWindow}
              onSelect={setDraftWindow}
            />
            <AppInput label="Pickup Stop" value={draftPickup} onChangeText={setDraftPickup} />
            <AppInput label="Drop Stop" value={draftDrop} onChangeText={setDraftDrop} />
            <AppButton
              label="Save Schedule & Stops"
              variant="primary"
              size="sm"
              onPress={() =>
                updateRoutePassSchedule(activeRoutePass.id, {
                  scheduleWindow: draftWindow,
                  pickupLocation: draftPickup,
                  dropLocation: draftDrop,
                })
              }
            />

            <Text style={styles.sectionTitle}>Assign Fixed Driver</Text>
            <View style={styles.chipWrap}>
              {approvedCaptains.map((cap) => {
                const active = activeRoutePass.fixedDriverId === cap.id;
                return (
                  <Pressable
                    key={cap.id}
                    onPress={() =>
                      assignFixedDriverToPass(activeRoutePass.id, 'Route Pass', cap.id, cap.name)
                    }
                    style={[styles.capChip, active ? styles.capChipActive : null]}
                  >
                    <Text style={styles.capChipText}>
                      {cap.name} ({cap.vehicleType})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : activeDistPass ? (
          <>
            <View style={styles.modalHeader}>
              <View style={styles.flex1}>
                <Text style={styles.modalTitle}>
                  {activeDistPass.id} · {activeDistPass.customerName}
                </Text>
                <Text style={styles.subtitle}>
                  {activeDistPass.totalKm} km · {activeDistPass.remainingKm} km remaining
                </Text>
              </View>
              <AppButton
                label="Close"
                variant="outline"
                size="sm"
                onPress={() => setSelectedDistPassId(null)}
              />
            </View>

            <Text style={styles.sectionTitle}>KM Deduction Ledger</Text>
            {passUsageHistory
              .filter((u) => u.passId === activeDistPass.id)
              .map((u) => (
                <View key={u.id} style={styles.itemCard}>
                  <Text style={styles.kvText}>
                    {u.rideId} · -{u.kmUsed ?? 0} km ({u.routeSummary})
                  </Text>
                  <Text style={styles.itemSub}>
                    OTP {u.otpVerified ? 'Verified' : 'Pending'} · {u.timestamp}
                  </Text>
                </View>
              ))}
          </>
        ) : null}
      </InFrameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, position: 'relative' },
  guardBox: { flex: 1, padding: 12, justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22, gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    backgroundColor: COLORS.warmTint,
  },
  bannerText: { flex: 1, fontSize: 11, color: COLORS.textWarm, lineHeight: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  subHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark, marginTop: 4 },
  formCard: {
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    borderRadius: 12,
    padding: 12,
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
  itemTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
  kvRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  kvText: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark, flexShrink: 1 },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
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
  switchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  switchLabel: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceGray,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.blue, borderRadius: 999 },
  historyBox: {
    backgroundColor: COLORS.surface,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 3,
  },
  reportGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reportCell: {
    width: '47%',
    minWidth: 140,
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  reportValue: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textSubtle },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.inkDark },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  capChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  capChipActive: { backgroundColor: COLORS.brandYellow, borderColor: COLORS.brandYellow },
  capChipText: { fontSize: 11, fontWeight: '600', color: COLORS.inkDark },
});
