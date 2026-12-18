import { Ionicons } from '@expo/vector-icons';
import { type Href, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { StatusBadge, type BadgeTone } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { dashboardApiService } from '../../services/dashboardApiService';
import { COLORS } from '../../theme/tokens';
import type { IoniconName } from '../../utils/notificationMeta';

export default function OperationsDashboardScreen() {
  const {
    rides,
    captains,
    customers,
    safetyTickets,
    transactions,
    payouts,
    routePasses,
    distancePasses,
    substituteEvents,
    auditLogs,
    updateCaptainKyc,
  } = useAdmin();
  const router = useRouter();

  const activeRides = rides.filter(
    (r) => r.status === 'Searching' || r.status === 'Captain Assigned' || r.status === 'On Trip'
  );
  const completedRides = rides.filter((r) => r.status === 'Completed');
  const cancelledRides = rides.filter((r) => r.status === 'Cancelled');
  const onlineCaptains = captains.filter((c) => c.onlineStatus !== 'Offline');
  const pendingKyc = captains.filter((c) => c.kycStatus === 'Pending');
  const openTickets = safetyTickets.filter((t) => t.status !== 'Resolved');
  const totalPassSalesCount = routePasses.length + distancePasses.length;
  const passRidesCount = rides.filter((r) => r.passApplied).length;
  const normalRidesCount = Math.max(rides.length - passRidesCount, 0);

  const grossRideRevenue = rides
    .filter((r) => r.status !== 'Cancelled')
    .reduce((sum, r) => sum + r.fare, 0);
  const completedPaymentsTotal = transactions
    .filter((t) => t.status === 'Completed' && t.kind !== 'Captain Payout')
    .reduce((sum, t) => sum + t.amount, 0);
  const pendingPayoutTotal = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const kpis: {
    label: string;
    value: string | number;
    sub: string;
    icon: IoniconName;
    bg: string;
    color: string;
  }[] = [
    {
      label: 'Customers',
      value: customers.length,
      sub: `${customers.filter((c) => c.activePass).length} on Pass`,
      icon: 'people-outline',
      bg: COLORS.blueBg,
      color: COLORS.blueDark,
    },
    {
      label: 'Riders Online',
      value: `${onlineCaptains.length}/${captains.length}`,
      sub: `${pendingKyc.length} KYC pending`,
      icon: 'bicycle-outline',
      bg: COLORS.greenBg,
      color: COLORS.greenDark,
    },
    {
      label: 'Bookings (Live)',
      value: `${rides.length} (${activeRides.length})`,
      sub: `${rides.filter((r) => r.status === 'Searching').length} awaiting rider`,
      icon: 'navigate-outline',
      bg: COLORS.amberBg,
      color: COLORS.amberText,
    },
    {
      label: 'Done / Cancelled',
      value: `${completedRides.length} / ${cancelledRides.length}`,
      sub: `${openTickets.length} safety open`,
      icon: 'car-outline',
      bg: COLORS.purpleBg,
      color: COLORS.purpleText,
    },
    {
      label: 'Pass Sales',
      value: totalPassSalesCount,
      sub: `${routePasses.length} Route · ${distancePasses.length} Distance`,
      icon: 'ticket-outline',
      bg: COLORS.amberBg,
      color: COLORS.amberText,
    },
    {
      label: 'Revenue Total',
      value: `₹${(grossRideRevenue + completedPaymentsTotal).toLocaleString()}`,
      sub: `Pending payouts ₹${pendingPayoutTotal.toLocaleString()}`,
      icon: 'cash-outline',
      bg: COLORS.greenBg,
      color: COLORS.greenDark,
    },
    {
      label: 'Open SOS',
      value: openTickets.length,
      sub: `${safetyTickets.filter((t) => t.severity === 'SOS Critical' && t.status !== 'Resolved').length} critical alerts`,
      icon: 'warning-outline',
      bg: COLORS.redBg,
      color: COLORS.redDark,
    },
  ];

  const weeklyTrend = [
    { day: 'Mon', amount: 1420 },
    { day: 'Tue', amount: 1680 },
    { day: 'Wed', amount: 1590 },
    { day: 'Thu', amount: 1840 },
    { day: 'Fri', amount: 2150 },
    { day: 'Sat', amount: 2390 },
    { day: 'Today', amount: grossRideRevenue + completedPaymentsTotal },
  ];
  const maxTrendAmt = Math.max(...weeklyTrend.map((d) => d.amount), 1);

  const statusBreakdown = [
    { label: 'Active (Searching / Assigned / On Trip)', count: activeRides.length, color: COLORS.blue },
    { label: 'Completed Rides', count: completedRides.length, color: COLORS.green },
    { label: 'Cancelled Rides', count: cancelledRides.length, color: COLORS.red },
  ];
  const maxRideCount = Math.max(rides.length, 1);

  const paymentModes = (['UPI', 'Ultra Pass', 'Ultra Wallet', 'Cash'] as const).map((mode) => {
    const modeRides = rides.filter((r) => r.paymentMode === mode && r.status !== 'Cancelled');
    return {
      mode,
      count: modeRides.length,
      amount: modeRides.reduce((s, r) => s + r.fare, 0),
    };
  });
  const maxPaymentAmt = Math.max(...paymentModes.map((p) => p.amount), 1);

  const badgeTone = (status: string): BadgeTone => {
    if (status === 'Completed' || status === 'Approved') return 'green';
    if (status === 'On Trip' || status === 'Captain Assigned') return 'blue';
    if (status === 'Searching' || status === 'Pending') return 'yellow';
    return 'red';
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      testID="dashboard-scroll"
    >
      <View style={styles.kpiGrid}>
        {kpis.map((item) => (
          <View key={item.label} style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>{item.label}</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={15} color={item.color} />
              </View>
            </View>
            <Text style={styles.kpiValue}>{item.value}</Text>
            <Text style={styles.kpiSub}>{item.sub}</Text>
          </View>
        ))}
      </View>

      <AppCard>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Ride Status &amp; Revenue Breakdown</Text>
            <Text style={styles.cardSub}>Computed from active bookings &amp; payments</Text>
          </View>
          <Ionicons name="time-outline" size={16} color={COLORS.amberText} />
        </View>

        <View style={styles.barList}>
          {statusBreakdown.map((item) => (
            <View key={item.label} style={styles.barRow}>
              <View style={styles.barMeta}>
                <Text style={styles.barMetaLabel}>{item.label}</Text>
                <Text style={styles.barMetaText}>
                  {item.count} / {rides.length}
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.round((item.count / maxRideCount) * 100)}%`,
                      backgroundColor: item.color,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionMiniTitle}>Pass vs Normal Rides ({passRidesCount} Pass · {normalRidesCount} Normal)</Text>
        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              {
                width: `${Math.round((passRidesCount / maxRideCount) * 100)}%`,
                backgroundColor: COLORS.brandYellow,
              },
            ]}
          />
        </View>

        <Text style={styles.sectionMiniTitle}>7-Day Revenue Volume</Text>
        <View style={styles.trendRow}>
          {weeklyTrend.map((d) => (
            <View key={d.day} style={styles.trendCol}>
              <View style={styles.trendTrack}>
                <View
                  style={[
                    styles.trendFill,
                    { height: `${Math.max(12, Math.round((d.amount / maxTrendAmt) * 100))}%` },
                  ]}
                />
              </View>
              <Text style={styles.trendLabel}>{d.day}</Text>
            </View>
          ))}
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionMiniTitle}>Fare Volume by Payment Mode</Text>
        <View style={styles.barList}>
          {paymentModes.map((pm) => (
            <View key={pm.mode} style={styles.barRow}>
              <View style={styles.barMeta}>
                <Text style={styles.barMetaLabel}>
                  {pm.mode} ({pm.count})
                </Text>
                <Text style={styles.barMetaText}>₹{pm.amount.toLocaleString()}</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.round((pm.amount / maxPaymentAmt) * 100)}%` },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      </AppCard>

      <AppCard>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Live City Dispatch &amp; Operational Alerts</Text>
            <Text style={styles.cardSub}>
              {dashboardApiService.isRealtimeConfigured
                ? 'Live GPS markers synced via WebSocket'
                : 'Map coordinates require live GPS telemetry WS (/ws/admin/telemetry); showing active zone snapshot'}
            </Text>
          </View>
          <AppButton
            label="Passes"
            variant="primary"
            size="sm"
            onPress={() => router.push('/passes' as Href)}
          />
        </View>

        <View style={styles.mapMockBox}>
          <View style={styles.mapBadgeRow}>
            <StatusBadge
              label={`${onlineCaptains.length} Online Drivers`}
              tone="green"
            />
            <StatusBadge
              label={`${activeRides.length} Active Trips`}
              tone="blue"
            />
            <StatusBadge
              label={`${substituteEvents.filter((e) => e.accepted === 'Pending').length} Sub Pending`}
              tone="yellow"
            />
          </View>
          <Text style={styles.itemMeta}>
            • Active Pass Corridor: R-01 (Gachibowli ↔ Hitech City) · 2 scheduled slots
          </Text>
          <Text style={styles.itemMeta}>
            • Expiring Passes: {routePasses.filter((p) => p.status === 'Expired').length} expired ·{' '}
            {pendingKyc.length} drivers awaiting KYC review
          </Text>
        </View>
      </AppCard>

      <AppCard>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Active Dispatch Queue</Text>
            <Text style={styles.cardSub}>Live rides across all 6 vehicle classes</Text>
          </View>
          <AppButton
            label="All Rides"
            variant="outline"
            size="sm"
            onPress={() => router.push('/rides')}
            icon={<Ionicons name="arrow-forward" size={12} color={COLORS.inkDark} />}
          />
        </View>

        <View style={styles.list}>
          {rides.slice(0, 4).map((ride) => (
            <View key={ride.id} style={styles.itemCard}>
              <View style={styles.itemTop}>
                <View style={styles.flex1}>
                  <Text style={styles.itemTitle}>
                    {ride.id} · {ride.customerName}
                  </Text>
                  <Text style={styles.itemMeta}>
                    PIN {ride.pin} · {ride.vehicleType} · ₹{ride.fare} ({ride.paymentMode})
                  </Text>
                </View>
                <StatusBadge label={ride.status} tone={badgeTone(ride.status)} />
              </View>
              <Text style={styles.itemMeta}>
                {ride.pickup} → {ride.drop}
              </Text>
            </View>
          ))}
        </View>
      </AppCard>

      <AppCard>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Captain KYC Approval Queue</Text>
            <Text style={styles.cardSub}>Verify Aadhaar, DL, Selfie &amp; RC</Text>
          </View>
          <AppButton
            label="All Riders"
            variant="outline"
            size="sm"
            onPress={() => router.push('/captains')}
            icon={<Ionicons name="arrow-forward" size={12} color={COLORS.inkDark} />}
          />
        </View>

        {pendingKyc.length === 0 ? (
          <Text style={styles.emptyText}>All Captain KYC submissions are reviewed.</Text>
        ) : (
          <View style={styles.list}>
            {pendingKyc.map((cap) => (
              <View key={cap.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.itemTitle}>{cap.name}</Text>
                    <Text style={styles.itemMeta}>
                      {cap.vehicleNumber} · {cap.zone}
                    </Text>
                  </View>
                  <StatusBadge label={cap.vehicleType} tone="yellow" />
                </View>
                <View style={styles.rowActions}>
                  <AppButton
                    label="Approve"
                    variant="success"
                    size="sm"
                    style={styles.flex1}
                    onPress={() => updateCaptainKyc(cap.id, 'Approved')}
                    icon={<Ionicons name="checkmark-circle-outline" size={14} color={COLORS.greenDark} />}
                  />
                  <AppButton
                    label="Reject"
                    variant="danger"
                    size="sm"
                    style={styles.flex1}
                    onPress={() => updateCaptainKyc(cap.id, 'Rejected')}
                    icon={<Ionicons name="close-circle-outline" size={14} color={COLORS.red} />}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </AppCard>

      <AppCard>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Recent Activities</Text>
            <Text style={styles.cardSub}>Latest audited operational actions</Text>
          </View>
          <AppButton
            label="Alerts"
            variant="outline"
            size="sm"
            onPress={() => router.push('/notifications')}
            icon={<Ionicons name="arrow-forward" size={12} color={COLORS.inkDark} />}
          />
        </View>

        <View style={styles.list}>
          {auditLogs.slice(0, 4).map((log) => (
            <View key={log.id} style={styles.auditRow}>
              <Ionicons name="pulse-outline" size={14} color={COLORS.amberText} />
              <View style={styles.flex1}>
                <Text style={styles.auditText}>
                  {log.action} <Text style={styles.auditTarget}>→ {log.target}</Text>
                </Text>
                <Text style={styles.auditSub}>
                  {log.actorName} · {log.timestamp}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 22,
    gap: 12,
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '47%',
    minWidth: 140,
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 5,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  kpiLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSubtle,
  },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  kpiSub: {
    fontSize: 11,
    color: COLORS.textSubtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  barList: {
    gap: 9,
  },
  barRow: {
    gap: 4,
  },
  barMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  barMetaLabel: {
    flex: 1,
    minWidth: 120,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkDark,
  },
  barMetaText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkDark,
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceGray,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.brandYellow,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 2,
  },
  sectionMiniTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textWarm,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    height: 76,
    paddingTop: 6,
  },
  trendCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    height: '100%',
  },
  trendTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 26,
    backgroundColor: COLORS.surfaceGray,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  trendFill: {
    width: '100%',
    backgroundColor: COLORS.inkDark,
    borderRadius: 6,
  },
  trendLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
  },
  mapMockBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  mapBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  list: {
    gap: 9,
  },
  itemCard: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 11,
    backgroundColor: COLORS.white,
    gap: 6,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  itemMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  rowActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.textSubtle,
    paddingVertical: 14,
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  auditText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkDark,
  },
  auditTarget: {
    fontWeight: '400',
    color: COLORS.textSubtle,
  },
  auditSub: {
    fontSize: 11,
    color: COLORS.textSubtle,
    marginTop: 2,
  },
});
