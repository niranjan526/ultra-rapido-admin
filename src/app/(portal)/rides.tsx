import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { FilterChips } from '../../components/ui/FilterChips';
import { InFrameModal } from '../../components/ui/InFrameModal';
import { StatusBadge, type BadgeTone } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS } from '../../theme/tokens';
import type { RideRecord } from '../../types/admin';

const STATUS_FILTERS: readonly ('All' | RideRecord['status'])[] = [
  'All',
  'Searching',
  'Captain Assigned',
  'On Trip',
  'Completed',
  'Cancelled',
];

const DATE_FILTERS: readonly ('All' | RideRecord['dateBucket'])[] = [
  'All',
  'Today',
  'Yesterday',
  'Last 7 Days',
];

export default function LiveRidesScreen() {
  const { rides, captains, assignCaptainToRide, updateRideStatus, resolveRideDispute } = useAdmin();
  const { confirmAction } = useNotifications();
  const [filter, setFilter] = useState<'All' | RideRecord['status']>('All');
  const [dateFilter, setDateFilter] = useState<'All' | RideRecord['dateBucket']>('All');
  const [search, setSearch] = useState('');
  const [selectedCaptainByRide, setSelectedCaptainByRide] = useState<Record<string, string>>({});
  const [reassigningRideId, setReassigningRideId] = useState<string | null>(null);
  const [selectedRideId, setSelectedRideId] = useState<string | null>(null);

  const selectedRide = selectedRideId
    ? rides.find((r) => r.id === selectedRideId) ?? null
    : null;

  const availableCaptains = captains.filter(
    (c) => c.kycStatus === 'Approved' && c.onlineStatus !== 'Offline'
  );

  const filteredRides = rides.filter((r) => {
    const matchesStatus = filter === 'All' || r.status === filter;
    const matchesDate = dateFilter === 'All' || r.dateBucket === dateFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      (r.captainName?.toLowerCase().includes(q) ?? false) ||
      r.pickup.toLowerCase().includes(q) ||
      r.drop.toLowerCase().includes(q);
    return matchesStatus && matchesDate && matchesQuery;
  });

  const badgeTone = (status: RideRecord['status']): BadgeTone => {
    if (status === 'Completed') return 'green';
    if (status === 'On Trip' || status === 'Captain Assigned') return 'blue';
    if (status === 'Searching') return 'yellow';
    return 'red';
  };

  const handleAssign = (rideId: string, isReassignment = false) => {
    const chosen = selectedCaptainByRide[rideId] || availableCaptains[0]?.name;
    if (!chosen) return;
    assignCaptainToRide(rideId, chosen, isReassignment);
    setReassigningRideId(null);
  };

  const handleCancelRide = (ride: RideRecord) => {
    confirmAction({
      title: `Cancel Ride ${ride.id}?`,
      message: `Cancel ${ride.customerName}'s ${ride.vehicleType} booking (${ride.pickup} → ${ride.drop})?`,
      confirmLabel: 'Cancel Ride',
      tone: 'danger',
      onConfirm: () => updateRideStatus(ride.id, 'Cancelled'),
    });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard>
          <View>
            <Text style={styles.title}>Live Rides &amp; Dispatch</Text>
            <Text style={styles.subtitle}>
              Monitor PIN trips, Ultra Pass redemptions, and assign or reassign Captains.
            </Text>
          </View>

          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search ride ID, customer, captain, pickup..."
          />

          <FilterChips options={STATUS_FILTERS} selected={filter} onSelect={setFilter} />
          <FilterChips options={DATE_FILTERS} selected={dateFilter} onSelect={setDateFilter} />

          <View style={styles.list}>
            {filteredRides.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No bookings match the selected filters.</Text>
              </View>
            ) : null}
            {filteredRides.map((ride) => {
              const canReassign = ride.status === 'Captain Assigned' || ride.status === 'On Trip';
              const showAssignSelect = ride.status === 'Searching' || reassigningRideId === ride.id;
              const chosenCap = selectedCaptainByRide[ride.id] ?? availableCaptains[0]?.name ?? '';

              return (
                <View key={ride.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex1}>
                      <Text style={styles.itemTitle}>{ride.id}</Text>
                      <Text style={styles.itemSub}>
                        PIN {ride.pin} · {ride.createdAt}
                      </Text>
                    </View>
                    <StatusBadge
                      label={ride.passApplied ? 'PASS' : 'NORMAL'}
                      tone={ride.passApplied ? 'blue' : 'gray'}
                    />
                    <StatusBadge label={ride.status} tone={badgeTone(ride.status)} />
                  </View>

                  <View style={styles.kvRow}>
                    <Text style={styles.kvText}>
                      <Text style={styles.bold}>{ride.customerName}</Text> ({ride.zone})
                    </Text>
                    <Text style={styles.bold}>
                      {ride.vehicleType} · ₹{ride.fare}
                    </Text>
                  </View>

                  <View style={styles.routeBox}>
                    <View style={styles.routeRow}>
                      <Ionicons name="location" size={13} color={COLORS.green} />
                      <Text style={styles.routeText}>{ride.pickup}</Text>
                    </View>
                    <View style={styles.routeRow}>
                      <Ionicons name="location" size={13} color={COLORS.red} />
                      <Text style={styles.routeText}>{ride.drop}</Text>
                    </View>
                  </View>

                  <Text style={styles.itemSub}>
                    Payment: <Text style={styles.bold}>{ride.paymentMode}</Text>
                    {ride.passApplied ? ' (Pass Applied)' : ''} · Rider:{' '}
                    <Text style={styles.bold}>{ride.captainName ?? 'Unassigned'}</Text>
                  </Text>

                  {showAssignSelect ? (
                    <View style={styles.assignBox}>
                      <Text style={styles.assignLabel}>
                        {canReassign ? 'Select Rider to Reassign:' : 'Select Rider to Assign:'}
                      </Text>
                      <View style={styles.chipWrap}>
                        {availableCaptains.map((cap) => {
                          const active = chosenCap === cap.name;
                          return (
                            <Pressable
                              key={cap.id}
                              onPress={() =>
                                setSelectedCaptainByRide((prev) => ({
                                  ...prev,
                                  [ride.id]: cap.name,
                                }))
                              }
                              style={[styles.capChip, active ? styles.capChipActive : null]}
                            >
                              <Text
                                style={[
                                  styles.capChipText,
                                  active ? styles.capChipTextActive : null,
                                ]}
                              >
                                {cap.name} ({cap.vehicleType})
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <View style={styles.actionsRow}>
                        <AppButton
                          label={canReassign ? 'Confirm Reassign' : 'Assign Rider'}
                          variant="primary"
                          size="sm"
                          onPress={() => handleAssign(ride.id, canReassign)}
                          icon={<Ionicons name="person-add-outline" size={13} color={COLORS.inkDark} />}
                        />
                        {reassigningRideId === ride.id ? (
                          <AppButton
                            label="Cancel"
                            variant="outline"
                            size="sm"
                            onPress={() => setReassigningRideId(null)}
                          />
                        ) : null}
                      </View>
                    </View>
                  ) : null}

                  <View style={styles.actionsRow}>
                    <AppButton
                      label="Details"
                      variant="outline"
                      size="sm"
                      onPress={() => setSelectedRideId(ride.id)}
                      icon={<Ionicons name="eye-outline" size={13} color={COLORS.inkDark} />}
                    />
                    {canReassign && reassigningRideId !== ride.id ? (
                      <AppButton
                        label="Reassign"
                        variant="outline"
                        size="sm"
                        onPress={() => setReassigningRideId(ride.id)}
                        icon={<Ionicons name="swap-horizontal" size={13} color={COLORS.inkDark} />}
                      />
                    ) : null}
                    {ride.status === 'Captain Assigned' ? (
                      <AppButton
                        label="Start Trip"
                        variant="dark"
                        size="sm"
                        onPress={() => updateRideStatus(ride.id, 'On Trip')}
                      />
                    ) : null}
                    {ride.status === 'Captain Assigned' || ride.status === 'On Trip' ? (
                      <AppButton
                        label="Complete"
                        variant="success"
                        size="sm"
                        onPress={() => updateRideStatus(ride.id, 'Completed')}
                        icon={<Ionicons name="checkmark-circle-outline" size={13} color={COLORS.greenDark} />}
                      />
                    ) : null}
                    {ride.status !== 'Completed' && ride.status !== 'Cancelled' ? (
                      <AppButton
                        label="Cancel"
                        variant="danger"
                        size="sm"
                        onPress={() => handleCancelRide(ride)}
                        icon={<Ionicons name="close-circle-outline" size={13} color={COLORS.red} />}
                      />
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={Boolean(selectedRide)}
        onClose={() => setSelectedRideId(null)}
        variant="center"
        testID="booking-details-modal"
      >
        {selectedRide ? (
          <>
            <View style={styles.modalHeader}>
              <View style={styles.flex1}>
                <Text style={styles.modalTitle}>Booking {selectedRide.id}</Text>
                <Text style={styles.subtitle}>
                  {selectedRide.createdAt} · {selectedRide.zone} Zone
                </Text>
              </View>
              <AppButton
                label="Close"
                variant="outline"
                size="sm"
                onPress={() => setSelectedRideId(null)}
              />
            </View>

            <View style={styles.detailGrid}>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>CUSTOMER</Text>
                <Text style={styles.detailValue}>{selectedRide.customerName}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>ASSIGNED RIDER</Text>
                <Text style={styles.detailValue}>{selectedRide.captainName ?? 'Unassigned'}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>PICKUP ({selectedRide.distanceKm} km)</Text>
                <Text style={styles.detailValue}>{selectedRide.pickup}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>DROP ({selectedRide.durationMins} min)</Text>
                <Text style={styles.detailValue}>{selectedRide.drop}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>TYPE &amp; PAYMENT</Text>
                <Text style={styles.detailValue}>
                  {selectedRide.passApplied ? 'Pass Ride' : 'Normal'} · {selectedRide.paymentMode}
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>OTP &amp; DISPUTE</Text>
                <Text style={styles.detailValue}>
                  PIN {selectedRide.pin} ({selectedRide.otpStatus}) · {selectedRide.disputeStatus}
                </Text>
              </View>
            </View>

            <View style={styles.fareBreakdownBox}>
              <Text style={styles.detailLabel}>FARE BREAKDOWN (₹{selectedRide.fare})</Text>
              <Text style={styles.itemSub}>
                Base ₹{selectedRide.fareBreakdown.baseFare} · Distance ₹{selectedRide.fareBreakdown.distanceFare} · Time ₹{selectedRide.fareBreakdown.timeFare}
              </Text>
              <Text style={styles.itemSub}>
                Waiting ₹{selectedRide.fareBreakdown.waitingCharge} · Surge ₹{selectedRide.fareBreakdown.surgeAmount} · Pass Disc -₹{selectedRide.fareBreakdown.passDiscount}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              {selectedRide.disputeStatus !== 'Resolved' ? (
                <AppButton
                  label="Resolve Dispute"
                  variant="success"
                  size="sm"
                  onPress={() => resolveRideDispute(selectedRide.id, 'Resolved', 'Resolved by Operations Admin')}
                />
              ) : null}
              {selectedRide.disputeStatus === 'None' ? (
                <AppButton
                  label="Flag Dispute"
                  variant="danger"
                  size="sm"
                  onPress={() => resolveRideDispute(selectedRide.id, 'Open', 'Flagged from Trip Details')}
                />
              ) : null}
            </View>
          </>
        ) : null}
      </InFrameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 22,
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  list: {
    gap: 10,
  },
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
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  itemSub: {
    fontSize: 11,
    color: COLORS.textSubtle,
  },
  kvRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  kvText: {
    fontSize: 12,
    color: COLORS.inkDark,
    flexShrink: 1,
  },
  bold: {
    fontWeight: '700',
    color: COLORS.inkDark,
    flexShrink: 1,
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
  routeBox: {
    gap: 3,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  routeText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: COLORS.inkDark,
  },
  assignBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 8,
  },
  assignLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textWarm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  capChip: {
    maxWidth: '100%',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  capChipActive: {
    backgroundColor: COLORS.brandYellow,
    borderColor: COLORS.brandYellow,
  },
  capChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  capChipTextActive: {
    color: COLORS.inkDark,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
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
  detailCell: {
    width: '47%',
    minWidth: 120,
    flexGrow: 1,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSubtle,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkDark,
    marginTop: 2,
  },
  fareBreakdownBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
});
