import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { FilterChips } from '../../../components/ui/FilterChips';
import { useAdmin } from '../../../context/AdminContext';
import { useNotifications } from '../../../context/NotificationContext';
import { COLORS } from '../../../theme/tokens';
import type { GlobalPolicySettings, PlatformFeatureFlags } from '../../../types/admin';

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
  const { featureFlags, toggleFeatureFlag, globalPolicies, updateGlobalPolicies } = useAdmin();
  const { confirmAction } = useNotifications();
  const router = useRouter();

  const [surgeCap, setSurgeCap] = useState(String(globalPolicies.baseSurgeCap));
  const [cancelFee, setCancelFee] = useState(String(globalPolicies.cancellationFeeRs));
  const [freeWindow, setFreeWindow] = useState(String(globalPolicies.freeCancelWindowMins));
  const [expiryDays, setExpiryDays] = useState(String(globalPolicies.passExpiryReminderDays));
  const [refundPolicy, setRefundPolicy] = useState<GlobalPolicySettings['passRefundPolicy']>(
    globalPolicies.passRefundPolicy
  );
  const [policySaved, setPolicySaved] = useState(false);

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

        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Global Fare, Refund &amp; Cancellation Policies</Text>
              <Text style={styles.subtitle}>
                Platform-wide caps &amp; reminders (pass rides remain surge-free)
              </Text>
            </View>
          </View>

          {policySaved ? (
            <View style={styles.savedBanner}>
              <Text style={styles.savedText}>Global policies saved and audited.</Text>
            </View>
          ) : null}

          <Text style={styles.policyLabel}>PASS REFUND POLICY (BUSINESS RULE #6)</Text>
          <FilterChips
            options={['Pro-Rata Only', 'Full within 24h', 'Admin Discretion'] as const}
            selected={refundPolicy}
            onSelect={setRefundPolicy}
          />

          <View style={styles.twoCol}>
            <AppInput
              label="Max Surge Cap (x)"
              value={surgeCap}
              onChangeText={setSurgeCap}
              keyboardType="decimal-pad"
              containerStyle={styles.halfCol}
            />
            <AppInput
              label="Cancellation Fee (₹)"
              value={cancelFee}
              onChangeText={setCancelFee}
              keyboardType="numeric"
              containerStyle={styles.halfCol}
            />
            <AppInput
              label="Free Cancel (Mins)"
              value={freeWindow}
              onChangeText={setFreeWindow}
              keyboardType="numeric"
              containerStyle={styles.halfCol}
            />
            <AppInput
              label="Pass Reminder (Days)"
              value={expiryDays}
              onChangeText={setExpiryDays}
              keyboardType="numeric"
              containerStyle={styles.halfCol}
            />
          </View>

          <View style={styles.policyActions}>
            <AppButton
              label="Save Global Policies"
              variant="primary"
              size="sm"
              onPress={() => {
                updateGlobalPolicies({
                  baseSurgeCap: Number(surgeCap) || 1.8,
                  cancellationFeeRs: Number(cancelFee) || 25,
                  freeCancelWindowMins: Number(freeWindow) || 3,
                  passExpiryReminderDays: Number(expiryDays) || 2,
                  passRefundPolicy: refundPolicy,
                });
                setPolicySaved(true);
              }}
            />
            <AppButton
              label="Pass Config"
              variant="outline"
              size="sm"
              onPress={() => router.push('/super/passes')}
            />
            <AppButton
              label="Fare Engine"
              variant="outline"
              size="sm"
              onPress={() => router.push('/super/pricing')}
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
  policyLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textWarm },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  halfCol: { width: '47%', minWidth: 120, flexGrow: 1 },
  policyActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  savedBanner: {
    padding: 9,
    borderRadius: 8,
    backgroundColor: COLORS.greenBg,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
  },
  savedText: { fontSize: 12, fontWeight: '600', color: COLORS.greenDark },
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
