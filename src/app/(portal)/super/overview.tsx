import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { useAdmin } from '../../../context/AdminContext';
import { COLORS } from '../../../theme/tokens';

export default function SuperOverviewScreen() {
  const { rides, captains, passPlans, payouts, adminUsers, auditLogs } = useAdmin();
  const router = useRouter();

  const grossRideRevenue = rides
    .filter((r) => r.status !== 'Cancelled')
    .reduce((sum, r) => sum + r.fare, 0);
  const driverPassRevenue = captains.filter((c) => c.driverPassActive).length * 29;
  const activePlans = passPlans.filter((p) => p.active).length;
  const pendingPayoutTotal = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const cityZones = [
    { zone: 'Indiranagar & Koramangala', demandIndex: '1.35x Peak', fillPct: 86 },
    { zone: 'HSR & Silk Board', demandIndex: '1.15x Moderate', fillPct: 72 },
    { zone: 'Electronic City & Whitefield', demandIndex: '1.0x Normal', fillPct: 64 },
  ];

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>Gross Volume</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: COLORS.amberBg }]}>
                <Ionicons name="cash-outline" size={15} color={COLORS.amberText} />
              </View>
            </View>
            <Text style={styles.kpiValue}>
              ₹{(grossRideRevenue + driverPassRevenue).toLocaleString()}
            </Text>
            <Text style={styles.kpiSub}>+₹{driverPassRevenue} Driver Passes</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>Pass Catalog</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: COLORS.blueBg }]}>
                <Ionicons name="ticket-outline" size={15} color={COLORS.blueDark} />
              </View>
            </View>
            <Text style={styles.kpiValue}>
              {activePlans} / {passPlans.length}
            </Text>
            <Text style={styles.kpiSub}>Route &amp; Distance Passes</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>Pending UPI</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: COLORS.greenBg }]}>
                <Ionicons name="trending-up-outline" size={15} color={COLORS.greenDark} />
              </View>
            </View>
            <Text style={styles.kpiValue}>₹{pendingPayoutTotal.toLocaleString()}</Text>
            <Text style={styles.kpiSub}>
              {payouts.filter((p) => p.status === 'Pending').length} requests queued
            </Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel}>Portal Admins</Text>
              <View style={[styles.kpiIconBox, { backgroundColor: COLORS.purpleBg }]}>
                <Ionicons name="shield-checkmark-outline" size={15} color={COLORS.purpleText} />
              </View>
            </View>
            <Text style={styles.kpiValue}>
              {adminUsers.filter((a) => a.status === 'Active').length}
            </Text>
            <Text style={styles.kpiSub}>{auditLogs.length} audit logs</Text>
          </View>
        </View>

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Zone Supply &amp; Surge Health</Text>
              <Text style={styles.subtitle}>Cluster telemetry across 6 vehicle classes</Text>
            </View>
            <AppButton
              label="Surge"
              variant="outline"
              size="sm"
              onPress={() => router.push('/super/pricing')}
              icon={<Ionicons name="arrow-forward" size={12} color={COLORS.inkDark} />}
            />
          </View>

          <View style={styles.list}>
            {cityZones.map((z) => (
              <View key={z.zone} style={styles.zoneRow}>
                <View style={styles.zoneMeta}>
                  <Text style={styles.zoneName}>{z.zone}</Text>
                  <Text style={styles.zoneStat}>
                    {z.demandIndex} · {z.fillPct}%
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${z.fillPct}%`,
                        backgroundColor: z.fillPct >= 80 ? COLORS.brandYellow : COLORS.inkDark,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>

          <View style={styles.promoBanner}>
            <Text style={styles.promoText}>
              <Text style={styles.bold}>Ultra Pass Governance:</Text> Configure Distance Pass
              (25–100+ KM) &amp; Shared Ride (max 7 pax) rules.
            </Text>
            <AppButton
              label="Configure Passes"
              variant="primary"
              size="sm"
              onPress={() => router.push('/super/passes')}
            />
          </View>
        </AppCard>

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Recent Governance Audit Trail</Text>
              <Text style={styles.subtitle}>Admin and Super Admin mutations</Text>
            </View>
            <AppButton
              label="RBAC"
              variant="outline"
              size="sm"
              onPress={() => router.push('/super/admins')}
              icon={<Ionicons name="arrow-forward" size={12} color={COLORS.inkDark} />}
            />
          </View>

          <View style={styles.list}>
            {auditLogs.slice(0, 5).map((log) => (
              <View key={log.id} style={styles.auditRow}>
                <Ionicons name="pulse-outline" size={14} color={COLORS.amberText} />
                <View style={styles.flex1}>
                  <Text style={styles.auditText}>
                    {log.action} <Text style={styles.auditTarget}>→ {log.target}</Text>
                  </Text>
                  <Text style={styles.auditSub}>
                    {log.actorName} ({log.actorRole}) · {log.timestamp}
                  </Text>
                </View>
              </View>
            ))}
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
    gap: 5,
  },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  kpiLabel: { flex: 1, flexShrink: 1, fontSize: 11, fontWeight: '600', color: COLORS.textSubtle },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: { fontSize: 18, fontWeight: '700', color: COLORS.inkDark },
  kpiSub: { fontSize: 11, color: COLORS.textSubtle },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted },
  list: { gap: 10 },
  zoneRow: { gap: 4 },
  zoneMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  zoneName: { flex: 1, minWidth: 130, fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
  zoneStat: { fontSize: 11, color: COLORS.textSubtle },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceGray,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 999 },
  promoBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.warmTint,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 8,
  },
  promoText: { fontSize: 12, color: COLORS.inkDark, lineHeight: 17 },
  bold: { fontWeight: '700' },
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
  auditText: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
  auditTarget: { fontWeight: '400', color: COLORS.textSubtle },
  auditSub: { fontSize: 11, color: COLORS.textSubtle, marginTop: 2 },
});
