import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppCard } from '../../../components/ui/AppCard';
import { useAdmin } from '../../../context/AdminContext';
import { useNotifications } from '../../../context/NotificationContext';
import { COLORS } from '../../../theme/tokens';
import type { PlatformFeatureFlags } from '../../../types/admin';

const FLAG_META: {
  key: keyof PlatformFeatureFlags;
  title: string;
  description: string;
  danger?: boolean;
}[] = [
  {
    key: 'distancePassEnabled',
    title: 'Distance Pass (25 – 100+ KM)',
    description: 'Enable distance-based monthly/weekly pass purchase across Customer app.',
  },
  {
    key: 'sharedRidePassEnabled',
    title: 'Shared Ride Preferences (Up to 7 Pax)',
    description: 'Allow Multi-passenger Maxi Cab & Travels Van shared booking in Ultra Pass.',
  },
  {
    key: 'instantUpiPayouts',
    title: 'Instant Captain UPI Payouts',
    description: 'Allow Captains on ₹29 Driver Pass to withdraw earnings immediately via UPI.',
  },
  {
    key: 'helmetMandatoryCheck',
    title: 'Mandatory Captain Selfie & Helmet Gate',
    description: 'Require live helmet & ID verification selfie before Captain goes Online.',
  },
  {
    key: 'sosAutoEscalation',
    title: 'SOS Auto-Escalation to Super Admin',
    description: 'Automatically escalate unresolved Critical SOS alerts after 3 minutes.',
  },
  {
    key: 'maintenanceMode',
    title: 'Platform Maintenance Mode',
    description: 'Temporarily pause new ride bookings while keeping active PIN trips running.',
    danger: true,
  },
];

export default function PlatformSettingsScreen() {
  const { featureFlags, toggleFeatureFlag } = useAdmin();
  const { confirmAction } = useNotifications();

  const handleToggle = (item: (typeof FLAG_META)[number]) => {
    if (item.key === 'maintenanceMode' && !featureFlags.maintenanceMode) {
      confirmAction({
        title: 'Enable Platform Maintenance Mode?',
        message:
          'This pauses all new ride bookings across Customer apps while keeping active trips running.',
        confirmLabel: 'Enable Maintenance Mode',
        tone: 'danger',
        onConfirm: () => toggleFeatureFlag(item.key),
      });
      return;
    }
    toggleFeatureFlag(item.key);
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
              <Text style={styles.title}>Global Feature Flags &amp; Safety</Text>
              <Text style={styles.subtitle}>
                Real-time runtime toggles for Customer &amp; Captain apps
              </Text>
            </View>
            <Ionicons name="options-outline" size={18} color={COLORS.amberText} />
          </View>

          <View style={styles.list}>
            {FLAG_META.map((item) => {
              const enabled = featureFlags[item.key];
              return (
                <View
                  key={item.key}
                  style={[
                    styles.flagCard,
                    item.danger && enabled ? styles.flagCardDanger : null,
                  ]}
                >
                  <View style={styles.flagBody}>
                    {item.danger ? (
                      <Ionicons name="warning-outline" size={16} color={COLORS.red} />
                    ) : null}
                    <View style={styles.flex1}>
                      <Text style={styles.flagTitle}>{item.title}</Text>
                      <Text style={styles.flagDesc}>{item.description}</Text>
                    </View>
                  </View>

                  <View style={styles.switchRow}>
                    <Switch
                      value={enabled}
                      onValueChange={() => handleToggle(item)}
                      trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                      thumbColor={COLORS.inkDark}
                    />
                    <Text style={styles.switchLabel}>{enabled ? 'Enabled' : 'Disabled'}</Text>
                  </View>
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
  scrollContent: { padding: 12, paddingBottom: 22 },
  flex1: { flex: 1, minWidth: 0 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  list: { gap: 10 },
  flagCard: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.white,
    gap: 8,
  },
  flagCardDanger: {
    borderColor: COLORS.redBorder,
    backgroundColor: '#FEF2F2',
  },
  flagBody: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  flagTitle: { fontSize: 13, fontWeight: '600', color: COLORS.inkDark },
  flagDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, lineHeight: 17 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  switchLabel: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark },
});
