import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { FilterChips } from '../../components/ui/FilterChips';
import { InFrameModal } from '../../components/ui/InFrameModal';
import { StatusBadge, type BadgeTone } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS } from '../../theme/tokens';
import type { CaptainRecord } from '../../types/admin';

const KYC_FILTERS: readonly ('All' | CaptainRecord['kycStatus'])[] = [
  'All',
  'Pending',
  'Approved',
  'Rejected',
  'Suspended',
];

const AVAILABILITY_FILTERS: readonly ('All' | CaptainRecord['onlineStatus'])[] = [
  'All',
  'Online',
  'On Trip',
  'Offline',
];

export default function CaptainsKycScreen() {
  const { captains, rides, updateCaptainKyc } = useAdmin();
  const { confirmAction } = useNotifications();
  const [filter, setFilter] = useState<'All' | CaptainRecord['kycStatus']>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'All' | CaptainRecord['onlineStatus']
  >('All');
  const [search, setSearch] = useState('');
  const [selectedCaptain, setSelectedCaptain] = useState<CaptainRecord | null>(null);

  const filtered = captains.filter((c) => {
    const matchesKyc = filter === 'All' || c.kycStatus === filter;
    const matchesAvail = availabilityFilter === 'All' || c.onlineStatus === availabilityFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.vehicleNumber.toLowerCase().includes(q) ||
      c.zone.toLowerCase().includes(q);
    return matchesKyc && matchesAvail && matchesQuery;
  });

  const kycTone = (status: CaptainRecord['kycStatus']): BadgeTone => {
    if (status === 'Approved') return 'green';
    if (status === 'Pending') return 'yellow';
    return 'red';
  };

  const handleSensitiveKyc = (cap: CaptainRecord, nextStatus: 'Rejected' | 'Suspended') => {
    confirmAction({
      title: `${nextStatus === 'Rejected' ? 'Reject' : 'Suspend'} ${cap.name}?`,
      message:
        nextStatus === 'Rejected'
          ? `Rejecting KYC will prevent ${cap.name} (${cap.vehicleNumber}) from going online.`
          : `Suspending ${cap.name} will revoke active dispatch eligibility until re-approved.`,
      confirmLabel: nextStatus === 'Rejected' ? 'Reject KYC' : 'Suspend Rider',
      tone: 'danger',
      onConfirm: () => updateCaptainKyc(cap.id, nextStatus),
    });
  };

  const captainRides = selectedCaptain
    ? rides.filter((r) => r.captainName === selectedCaptain.name)
    : [];

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <AppCard>
          <View style={styles.headerRow}>
            <View style={styles.flex1}>
              <Text style={styles.title}>Captains &amp; 4-Step KYC</Text>
              <Text style={styles.subtitle}>
                Aadhaar, DL, Selfie+ID, RC verification &amp; ride history
              </Text>
            </View>
            <View style={styles.pendingPill}>
              <Ionicons name="document-text-outline" size={13} color={COLORS.textSubtle} />
              <Text style={styles.pendingText}>
                {captains.filter((c) => c.kycStatus === 'Pending').length} pending
              </Text>
            </View>
          </View>

          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search rider, plate, zone..."
          />

          <FilterChips options={KYC_FILTERS} selected={filter} onSelect={setFilter} />
          <FilterChips
            options={AVAILABILITY_FILTERS}
            selected={availabilityFilter}
            onSelect={setAvailabilityFilter}
          />

          <View style={styles.list}>
            {filtered.map((cap) => (
              <View key={cap.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.itemTitle}>{cap.name}</Text>
                    <Text style={styles.itemSub}>
                      {cap.phone} · {cap.zone}
                    </Text>
                  </View>
                  <StatusBadge label={cap.kycStatus} tone={kycTone(cap.kycStatus)} />
                </View>

                <View style={styles.kvRow}>
                  <Text style={styles.kvText}>
                    <Text style={styles.bold}>{cap.vehicleType}</Text> · {cap.model} (
                    {cap.vehicleNumber})
                  </Text>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color={COLORS.brandYellow} />
                    <Text style={styles.kvText}>{cap.rating}</Text>
                  </View>
                </View>

                <View style={styles.docsRow}>
                  {[
                    { label: 'Aadhaar', ok: cap.documents.aadhaar },
                    { label: 'DL', ok: cap.documents.drivingLicense },
                    { label: 'Selfie+ID', ok: cap.documents.selfieWithId },
                    { label: 'RC', ok: cap.documents.rcValid },
                    { label: 'Insurance', ok: cap.documents.insuranceValid },
                  ].map((doc) => (
                    <StatusBadge
                      key={doc.label}
                      label={`${doc.ok ? '✓' : '✗'} ${doc.label}`}
                      tone={doc.ok ? 'green' : 'red'}
                    />
                  ))}
                </View>

                <View style={styles.kvRow}>
                  <StatusBadge
                    label={cap.driverPassActive ? '₹29 Zero-Comm Active' : 'No ₹29 Pass'}
                    tone={cap.driverPassActive ? 'blue' : 'gray'}
                  />
                  <Text style={styles.itemSub}>
                    Today ₹{cap.todayEarnings} · Wallet ₹{cap.walletBalance}
                  </Text>
                </View>

                <View style={styles.actionsRow}>
                  <AppButton
                    label="Details"
                    variant="outline"
                    size="sm"
                    onPress={() => setSelectedCaptain(cap)}
                    icon={<Ionicons name="eye-outline" size={13} color={COLORS.inkDark} />}
                  />
                  {cap.kycStatus !== 'Approved' ? (
                    <AppButton
                      label="Approve"
                      variant="success"
                      size="sm"
                      onPress={() => updateCaptainKyc(cap.id, 'Approved')}
                      icon={
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={13}
                          color={COLORS.greenDark}
                        />
                      }
                    />
                  ) : null}
                  {cap.kycStatus === 'Pending' ? (
                    <AppButton
                      label="Reject"
                      variant="danger"
                      size="sm"
                      onPress={() => handleSensitiveKyc(cap, 'Rejected')}
                      icon={<Ionicons name="close-circle-outline" size={13} color={COLORS.red} />}
                    />
                  ) : null}
                  {cap.kycStatus === 'Approved' ? (
                    <AppButton
                      label="Suspend"
                      variant="outline"
                      size="sm"
                      onPress={() => handleSensitiveKyc(cap, 'Suspended')}
                      icon={<Ionicons name="ban-outline" size={13} color={COLORS.inkDark} />}
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={Boolean(selectedCaptain)}
        onClose={() => setSelectedCaptain(null)}
        variant="center"
        testID="rider-details-modal"
      >
        {selectedCaptain ? (
          <>
            <View style={styles.modalHeader}>
              <View style={styles.flex1}>
                <Text style={styles.modalTitle}>{selectedCaptain.name}</Text>
                <Text style={styles.subtitle}>
                  {selectedCaptain.phone} · {selectedCaptain.zone} · {selectedCaptain.rating} ★
                </Text>
              </View>
              <AppButton
                label="Close"
                variant="outline"
                size="sm"
                onPress={() => setSelectedCaptain(null)}
              />
            </View>

            <View style={styles.detailGrid}>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>VEHICLE</Text>
                <Text style={styles.detailValue}>
                  {selectedCaptain.vehicleType} ({selectedCaptain.model})
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>PLATE NUMBER</Text>
                <Text style={styles.detailValue}>{selectedCaptain.vehicleNumber}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>STATUS &amp; KYC</Text>
                <Text style={styles.detailValue}>
                  {selectedCaptain.onlineStatus} · {selectedCaptain.kycStatus}
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>EARNINGS &amp; WALLET</Text>
                <Text style={styles.detailValue}>
                  ₹{selectedCaptain.todayEarnings} · Wallet ₹{selectedCaptain.walletBalance}
                </Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Rider Ride History ({captainRides.length})</Text>
            {captainRides.length === 0 ? (
              <Text style={styles.itemSub}>No rides recorded in current state.</Text>
            ) : (
              <View style={styles.list}>
                {captainRides.map((r) => (
                  <View key={r.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={styles.kvText}>
                        <Text style={styles.bold}>
                          {r.id} · {r.customerName}
                        </Text>
                      </Text>
                      <StatusBadge label={r.status} tone="gray" />
                    </View>
                    <Text style={styles.itemSub}>
                      {r.pickup} → {r.drop} · ₹{r.fare}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : null}
      </InFrameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, position: 'relative' },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22 },
  flex1: { flex: 1, minWidth: 0 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  pendingPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pendingText: { fontSize: 11, color: COLORS.textSubtle, fontWeight: '600' },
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
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kvText: { fontSize: 12, color: COLORS.inkDark, flexShrink: 1 },
  bold: { fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  docsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.inkDark },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  detailCell: { width: '47%' },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textSubtle },
  detailValue: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
});
