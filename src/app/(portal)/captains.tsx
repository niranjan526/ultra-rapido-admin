import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  const {
    captains,
    rides,
    captainActionLoadingIds,
    canManageCaptainSuspension,
    updateCaptainKyc,
    suspendCaptain,
    unsuspendCaptain,
  } = useAdmin();
  const { confirmAction } = useNotifications();
  const [filter, setFilter] = useState<'All' | CaptainRecord['kycStatus']>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'All' | CaptainRecord['onlineStatus']
  >('All');
  const [search, setSearch] = useState('');
  const [selectedCaptainId, setSelectedCaptainId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const selectedCaptain = selectedCaptainId
    ? captains.find((c) => c.id === selectedCaptainId) ?? null
    : null;

  const filtered = captains.filter((c) => {
    const matchesKyc = filter === 'All' || c.kycStatus === filter;
    const matchesAvail = availabilityFilter === 'All' || c.onlineStatus === availabilityFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.vehicleNumber.toLowerCase().includes(q) ||
      c.zone.toLowerCase().includes(q);
    return matchesKyc && matchesAvail && matchesQuery;
  });

  const kycTone = (status: CaptainRecord['kycStatus']): BadgeTone => {
    if (status === 'Approved') return 'green';
    if (status === 'Pending') return 'yellow';
    return 'red';
  };

  const handleApproveKyc = async (cap: CaptainRecord) => {
    if (captainActionLoadingIds[cap.id]) return;
    const res = await updateCaptainKyc(cap.id, 'Approved');
    setFeedback({ tone: res.ok ? 'success' : 'error', message: res.message });
  };

  const handleRejectKyc = (cap: CaptainRecord) => {
    if (captainActionLoadingIds[cap.id]) return;
    confirmAction({
      title: `Reject ${cap.name}?`,
      message: `Rejecting KYC will prevent ${cap.name} (${cap.vehicleNumber}) from going online.`,
      confirmLabel: 'Reject KYC',
      tone: 'danger',
      onConfirm: async () => {
        const res = await updateCaptainKyc(cap.id, 'Rejected');
        setFeedback({ tone: res.ok ? 'success' : 'error', message: res.message });
      },
    });
  };

  const handleSuspendCaptain = (cap: CaptainRecord) => {
    if (!canManageCaptainSuspension || captainActionLoadingIds[cap.id]) return;
    confirmAction({
      title: 'Suspend Captain?',
      message: 'Are you sure you want to suspend this captain?',
      cancelLabel: 'Cancel',
      confirmLabel: 'Confirm Suspend',
      tone: 'danger',
      onConfirm: async () => {
        const res = await suspendCaptain(cap.id);
        setFeedback({ tone: res.ok ? 'success' : 'error', message: res.message });
      },
    });
  };

  const handleRemoveSuspension = (cap: CaptainRecord) => {
    if (!canManageCaptainSuspension || captainActionLoadingIds[cap.id]) return;
    confirmAction({
      title: 'Remove Suspension?',
      message: "Are you sure you want to restore this captain's account?",
      cancelLabel: 'Cancel',
      confirmLabel: 'Remove Suspension',
      tone: 'primary',
      onConfirm: async () => {
        const res = await unsuspendCaptain(cap.id);
        setFeedback({ tone: res.ok ? 'success' : 'error', message: res.message });
      },
    });
  };

  const captainRides = selectedCaptain
    ? rides.filter((r) => r.captainName === selectedCaptain.name)
    : [];

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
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

          {feedback ? (
            <View
              style={[
                styles.feedbackBanner,
                feedback.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError,
              ]}
              testID="captain-action-feedback"
            >
              <Ionicons
                name={feedback.tone === 'success' ? 'checkmark-circle' : 'alert-circle'}
                size={15}
                color={feedback.tone === 'success' ? COLORS.greenDark : COLORS.red}
              />
              <Text
                style={[
                  styles.feedbackText,
                  feedback.tone === 'success'
                    ? styles.feedbackTextSuccess
                    : styles.feedbackTextError,
                ]}
              >
                {feedback.message}
              </Text>
              <Pressable
                onPress={() => setFeedback(null)}
                accessibilityRole="button"
                accessibilityLabel="Dismiss feedback"
              >
                <Ionicons name="close" size={14} color={COLORS.textSubtle} />
              </Pressable>
            </View>
          ) : null}

          <View style={styles.list}>
            {filtered.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No captains match the selected filters.</Text>
              </View>
            ) : null}
            {filtered.map((cap) => {
              const isSuspended = cap.kycStatus === 'Suspended';
              const isProcessing = Boolean(captainActionLoadingIds[cap.id]);

              return (
                <View key={cap.id} style={styles.itemCard} testID={`captain-card-${cap.id}`}>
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
                      label={
                        cap.fixedPassRoute
                          ? `Fixed Pass ${cap.fixedPassRoute}`
                          : cap.driverPassActive
                          ? '₹29 Zero-Comm Active'
                          : 'No ₹29 Pass'
                      }
                      tone={cap.fixedPassRoute || cap.driverPassActive ? 'blue' : 'gray'}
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
                      onPress={() => setSelectedCaptainId(cap.id)}
                      icon={<Ionicons name="eye-outline" size={13} color={COLORS.inkDark} />}
                    />
                    {isSuspended ? (
                      canManageCaptainSuspension ? (
                        <AppButton
                          label={isProcessing ? 'Restoring...' : 'Remove Suspension'}
                          variant="success"
                          size="sm"
                          loading={isProcessing}
                          disabled={isProcessing}
                          onPress={() => handleRemoveSuspension(cap)}
                          icon={
                            <Ionicons name="refresh-outline" size={13} color={COLORS.greenDark} />
                          }
                        />
                      ) : null
                    ) : (
                      <>
                        {cap.kycStatus !== 'Approved' ? (
                          <AppButton
                            label="Approve"
                            variant="success"
                            size="sm"
                            disabled={isProcessing}
                            onPress={() => void handleApproveKyc(cap)}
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
                            disabled={isProcessing}
                            onPress={() => handleRejectKyc(cap)}
                            icon={
                              <Ionicons name="close-circle-outline" size={13} color={COLORS.red} />
                            }
                          />
                        ) : null}
                        {canManageCaptainSuspension ? (
                          <AppButton
                            label={isProcessing ? 'Suspending...' : 'Suspend'}
                            variant="outline"
                            size="sm"
                            loading={isProcessing}
                            disabled={isProcessing}
                            onPress={() => handleSuspendCaptain(cap)}
                            icon={<Ionicons name="ban-outline" size={13} color={COLORS.red} />}
                          />
                        ) : null}
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={Boolean(selectedCaptain)}
        onClose={() => setSelectedCaptainId(null)}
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
                onPress={() => setSelectedCaptainId(null)}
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

            {selectedCaptain.suspensionHistory && selectedCaptain.suspensionHistory.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>
                  Suspension History ({selectedCaptain.suspensionHistory.length})
                </Text>
                <View style={styles.list}>
                  {selectedCaptain.suspensionHistory.slice(0, 4).map((entry) => (
                    <View key={entry.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <Text style={[styles.kvText, styles.flex1]}>
                          <Text style={styles.bold}>{entry.action}</Text> → {entry.resultingStatus}
                        </Text>
                        <Text style={styles.itemSub}>By {entry.actorName}</Text>
                      </View>
                      <Text style={styles.itemSub}>
                        Previous status: {entry.previousStatus} ·{' '}
                        {new Date(entry.timestamp).toLocaleString()}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {selectedCaptain.vehiclePhotos &&
            (selectedCaptain.vehiclePhotos.frontImageUrl ||
              selectedCaptain.vehiclePhotos.sideImageUrl ||
              selectedCaptain.vehiclePhotos.rearImageUrl) ? (
              <>
                <Text style={styles.sectionTitle}>Vehicle Photos</Text>
                <View style={styles.mediaRow}>
                  {[
                    { label: 'Front', url: selectedCaptain.vehiclePhotos.frontImageUrl },
                    { label: 'Side', url: selectedCaptain.vehiclePhotos.sideImageUrl },
                    { label: 'Rear', url: selectedCaptain.vehiclePhotos.rearImageUrl },
                  ]
                    .filter((item): item is { label: string; url: string } => Boolean(item.url))
                    .map((item) => (
                      <Pressable
                        key={item.label}
                        onPress={() => void Linking.openURL(item.url)}
                        style={styles.mediaThumbBox}
                      >
                        <Image source={{ uri: item.url }} style={styles.mediaThumb} />
                        <Text style={styles.mediaLabel}>{item.label}</Text>
                      </Pressable>
                    ))}
                </View>
              </>
            ) : null}

            {selectedCaptain.documentFiles && selectedCaptain.documentFiles.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>
                  Uploaded KYC Files ({selectedCaptain.documentFiles.length})
                </Text>
                <View style={styles.list}>
                  {selectedCaptain.documentFiles.map((doc) => (
                    <View key={doc.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <Text style={[styles.kvText, styles.bold, styles.flex1]}>
                          {doc.documentType}
                          {doc.documentNumber ? ` (${doc.documentNumber})` : ''}
                        </Text>
                        <StatusBadge
                          label={doc.status}
                          tone={doc.status === 'verified' ? 'green' : doc.status === 'rejected' ? 'red' : 'yellow'}
                        />
                      </View>
                      <View style={styles.actionsRow}>
                        {doc.frontFileUrl ? (
                          <AppButton
                            label="View Front"
                            variant="outline"
                            size="sm"
                            onPress={() => void Linking.openURL(doc.frontFileUrl!)}
                          />
                        ) : null}
                        {doc.backFileUrl ? (
                          <AppButton
                            label="View Back"
                            variant="outline"
                            size="sm"
                            onPress={() => void Linking.openURL(doc.backFileUrl!)}
                          />
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <Text style={styles.sectionTitle}>Rider Ride History ({captainRides.length})</Text>
            {captainRides.length === 0 ? (
              <Text style={styles.itemSub}>No rides recorded in current state.</Text>
            ) : (
              <View style={styles.list}>
                {captainRides.map((r) => (
                  <View key={r.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={[styles.kvText, styles.flex1]}>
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
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: COLORS.greenBg,
    borderColor: COLORS.greenBorder,
  },
  feedbackError: {
    backgroundColor: COLORS.redBg,
    borderColor: COLORS.redBorder,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  feedbackTextSuccess: {
    color: COLORS.greenDark,
  },
  feedbackTextError: {
    color: COLORS.red,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSubtle,
    fontWeight: '500',
  },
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
    flexWrap: 'wrap',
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
  detailCell: { width: '47%', minWidth: 120, flexGrow: 1 },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textSubtle },
  detailValue: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  mediaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mediaThumbBox: {
    width: 92,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  mediaThumb: { width: 92, height: 68 },
  mediaLabel: { fontSize: 10, fontWeight: '600', color: COLORS.inkDark, paddingVertical: 4 },
});
