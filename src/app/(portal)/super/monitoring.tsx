import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { StatusBadge, type BadgeTone } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { REQUIRED_BACKEND_ENDPOINTS } from '../../../services/dashboardApiService';
import { COLORS } from '../../../theme/tokens';
import type { ServiceHealthItem } from '../../../types/admin';

export default function SuperMonitoringScreen() {
  const { serviceHealth, refreshServiceHealth } = useAdmin();

  const statusTone = (status: ServiceHealthItem['status']): BadgeTone => {
    if (status === 'Operational') return 'green';
    if (status === 'Degraded') return 'yellow';
    return 'red';
  };

  const healthyCount = serviceHealth.filter((s) => s.status === 'Operational').length;
  const unconfiguredCount = serviceHealth.filter((s) => s.status === 'Unconfigured').length;

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Services Operational</Text>
            <Text style={styles.kpiValue}>
              {healthyCount} / {serviceHealth.length}
            </Text>
            <Text style={styles.itemSub}>Frontend &amp; notification subsystems</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Missing Backend Links</Text>
            <Text style={styles.kpiValue}>{unconfiguredCount}</Text>
            <Text style={styles.itemSub}>REST API / WS env endpoints</Text>
          </View>
        </View>

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>System Health &amp; Service Monitor</Text>
              <Text style={styles.subtitle}>
                Backend API, PostgreSQL, Payment Gateway, Notifications &amp; Socket.IO status
              </Text>
            </View>
            <AppButton
              label="Refresh"
              variant="outline"
              size="sm"
              onPress={refreshServiceHealth}
              icon={<Ionicons name="refresh-outline" size={13} color={COLORS.inkDark} />}
            />
          </View>

          <View style={styles.list}>
            {serviceHealth.map((svc) => (
              <View key={svc.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.itemTitle}>{svc.service}</Text>
                    <Text style={styles.itemSub}>
                      {svc.latencyMs !== null ? `${svc.latencyMs} ms · ` : ''}Checked {svc.lastChecked}
                    </Text>
                  </View>
                  <StatusBadge label={svc.status} tone={statusTone(svc.status)} />
                </View>
                <Text style={styles.detailText}>{svc.detail}</Text>
              </View>
            ))}
          </View>
        </AppCard>

        <AppCard>
          <Text style={styles.title}>Required Backend Endpoints &amp; Streams</Text>
          <Text style={styles.subtitle}>
            Connect EXPO_PUBLIC_API_BASE_URL &amp; EXPO_PUBLIC_WS_URL to activate live telemetry
          </Text>
          <View style={styles.list}>
            {REQUIRED_BACKEND_ENDPOINTS.map((ep) => (
              <View key={ep} style={styles.endpointRow}>
                <Ionicons name="link-outline" size={14} color={COLORS.amberText} />
                <Text style={styles.endpointText}>{ep}</Text>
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
  list: { gap: 10 },
  itemCard: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.white,
    gap: 6,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  detailText: { fontSize: 12, color: COLORS.textMuted },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 9,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  endpointText: { flex: 1, fontSize: 11, color: COLORS.inkDark, fontFamily: 'monospace' },
});
