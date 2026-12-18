import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { FilterChips } from '../../components/ui/FilterChips';
import { InFrameModal } from '../../components/ui/InFrameModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS } from '../../theme/tokens';
import type { CustomerRecord } from '../../types/admin';

const STATUS_FILTERS: readonly ('All' | CustomerRecord['status'])[] = [
  'All',
  'Active',
  'Flagged',
  'Suspended',
];

export default function CustomersScreen() {
  const {
    customers,
    rides,
    routePasses,
    distancePasses,
    transactions,
    safetyTickets,
    creditCustomerWallet,
    toggleCustomerFlag,
    updateCustomerStatus,
  } = useAdmin();
  const { confirmAction } = useNotifications();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CustomerRecord['status']>('All');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const selectedCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) ?? null
    : null;

  const filtered = customers.filter((c) => {
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.zone.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleToggleFlag = (cust: CustomerRecord) => {
    const flagging = cust.status === 'Active';
    confirmAction({
      title: flagging ? `Flag ${cust.name}?` : `Restore ${cust.name}?`,
      message: flagging
        ? `Flagging ${cust.name} marks the customer account for review in support operations.`
        : `Restore ${cust.name} back to Active customer status?`,
      confirmLabel: flagging ? 'Flag Customer' : 'Restore Active',
      tone: flagging ? 'danger' : 'primary',
      onConfirm: () => toggleCustomerFlag(cust.id),
    });
  };

  const handleSuspendOrRestore = (cust: CustomerRecord) => {
    const suspending = cust.status !== 'Suspended';
    confirmAction({
      title: suspending ? `Suspend ${cust.name}?` : `Reactivate ${cust.name}?`,
      message: suspending
        ? `Suspending ${cust.name} blocks ride bookings and pass purchases until reactivated.`
        : `Reactivate ${cust.name}'s account back to Active status?`,
      confirmLabel: suspending ? 'Suspend Account' : 'Reactivate Account',
      tone: suspending ? 'danger' : 'primary',
      onConfirm: () => updateCustomerStatus(cust.id, suspending ? 'Suspended' : 'Active'),
    });
  };

  const customerRides = selectedCustomer
    ? rides.filter((r) => r.customerName === selectedCustomer.name)
    : [];
  const customerPasses = selectedCustomer
    ? [
        ...routePasses
          .filter((p) => p.customerName === selectedCustomer.name)
          .map((p) => ({ id: p.id, title: p.planName, meta: `${p.usedRides}/${p.totalRides} rides · ${p.status}` })),
        ...distancePasses
          .filter((p) => p.customerName === selectedCustomer.name)
          .map((p) => ({ id: p.id, title: p.planName, meta: `${p.remainingKm} km left · ${p.status}` })),
      ]
    : [];
  const customerPayments = selectedCustomer
    ? transactions.filter((t) => t.partyName === selectedCustomer.name)
    : [];
  const customerComplaints = selectedCustomer
    ? safetyTickets.filter((t) => t.reporterName === selectedCustomer.name)
    : [];

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard>
          <View>
            <Text style={styles.title}>Customers, Passes &amp; Wallets</Text>
            <Text style={styles.subtitle}>
              View profiles, booking history, Ultra Pass status, and wallet credits.
            </Text>
          </View>

          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, phone, email, zone..."
          />

          <FilterChips options={STATUS_FILTERS} selected={statusFilter} onSelect={setStatusFilter} />

          <View style={styles.list}>
            {filtered.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No customers match the selected filters.</Text>
              </View>
            ) : null}
            {filtered.map((cust) => (
              <View key={cust.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.flex1}>
                    <Text style={styles.itemTitle}>{cust.name}</Text>
                    <Text style={styles.itemSub}>{cust.phone}</Text>
                    <Text style={styles.itemSub}>{cust.email}</Text>
                  </View>
                  <StatusBadge
                    label={cust.status}
                    tone={
                      cust.status === 'Active'
                        ? 'green'
                        : cust.status === 'Flagged'
                        ? 'yellow'
                        : 'red'
                    }
                  />
                </View>

                <View style={styles.kvRow}>
                  <Text style={styles.kvText}>
                    {cust.zone} · {cust.totalRides} rides
                  </Text>
                  <Text style={styles.walletText}>Wallet ₹{cust.walletBalance}</Text>
                </View>

                <StatusBadge
                  label={cust.activePass ?? 'Pay-per-ride'}
                  tone={cust.activePass ? 'blue' : 'gray'}
                  icon={
                    cust.activePass ? (
                      <Ionicons name="ticket-outline" size={11} color={COLORS.blueDark} />
                    ) : undefined
                  }
                />

                <View style={styles.actionsRow}>
                  <AppButton
                    label="Details"
                    variant="outline"
                    size="sm"
                    onPress={() => setSelectedCustomerId(cust.id)}
                    icon={<Ionicons name="eye-outline" size={13} color={COLORS.inkDark} />}
                  />
                  <AppButton
                    label="+₹50 Credit"
                    variant="primary"
                    size="sm"
                    onPress={() => creditCustomerWallet(cust.id, 50)}
                    icon={<Ionicons name="wallet-outline" size={13} color={COLORS.inkDark} />}
                  />
                  {cust.status !== 'Suspended' ? (
                    <AppButton
                      label={cust.status === 'Active' ? 'Flag' : 'Unflag'}
                      variant={cust.status === 'Active' ? 'outline' : 'success'}
                      size="sm"
                      onPress={() => handleToggleFlag(cust)}
                      icon={
                        <Ionicons
                          name="flag-outline"
                          size={13}
                          color={cust.status === 'Active' ? COLORS.inkDark : COLORS.greenDark}
                        />
                      }
                    />
                  ) : null}
                  <AppButton
                    label={cust.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                    variant={cust.status === 'Suspended' ? 'success' : 'danger'}
                    size="sm"
                    onPress={() => handleSuspendOrRestore(cust)}
                    icon={
                      <Ionicons
                        name={cust.status === 'Suspended' ? 'refresh-outline' : 'ban-outline'}
                        size={13}
                        color={cust.status === 'Suspended' ? COLORS.greenDark : COLORS.red}
                      />
                    }
                  />
                </View>
              </View>
            ))}
          </View>
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomerId(null)}
        variant="center"
        testID="customer-details-modal"
      >
        {selectedCustomer ? (
          <>
            <View style={styles.modalHeader}>
              <View style={styles.flex1}>
                <Text style={styles.modalTitle}>{selectedCustomer.name}</Text>
                <Text style={styles.subtitle}>
                  {selectedCustomer.phone} · {selectedCustomer.email}
                </Text>
              </View>
              <AppButton
                label="Close"
                variant="outline"
                size="sm"
                onPress={() => setSelectedCustomerId(null)}
              />
            </View>

            <View style={styles.detailGrid}>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>ACCOUNT STATUS</Text>
                <Text style={styles.detailValue}>{selectedCustomer.status}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>CITY ZONE</Text>
                <Text style={styles.detailValue}>{selectedCustomer.zone}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>ULTRA WALLET</Text>
                <Text style={styles.detailValue}>₹{selectedCustomer.walletBalance}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>ACTIVE PASS</Text>
                <Text style={styles.detailValue}>{selectedCustomer.activePass ?? 'None'}</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>
              Pass History ({customerPasses.length})
            </Text>
            {customerPasses.length === 0 ? (
              <Text style={styles.itemSub}>No purchased passes on record.</Text>
            ) : (
              <View style={styles.list}>
                {customerPasses.map((p) => (
                  <View key={p.id} style={styles.itemCard}>
                    <Text style={styles.boldText}>{p.id} · {p.title}</Text>
                    <Text style={styles.itemSub}>{p.meta}</Text>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.sectionTitle}>
              Payment History ({customerPayments.length})
            </Text>
            {customerPayments.length === 0 ? (
              <Text style={styles.itemSub}>No customer payment records.</Text>
            ) : (
              <View style={styles.list}>
                {customerPayments.map((t) => (
                  <View key={t.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={[styles.boldText, styles.flex1]}>
                        {t.id} · ₹{t.amount} ({t.kind})
                      </Text>
                      <StatusBadge label={t.status} tone="gray" />
                    </View>
                    <Text style={styles.itemSub}>{t.mode} · {t.timestamp}</Text>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.sectionTitle}>
              Complaints &amp; Tickets ({customerComplaints.length})
            </Text>
            {customerComplaints.length === 0 ? (
              <Text style={styles.itemSub}>No complaints filed.</Text>
            ) : (
              <View style={styles.list}>
                {customerComplaints.map((tk) => (
                  <View key={tk.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={[styles.boldText, styles.flex1]}>{tk.id} · {tk.category}</Text>
                      <StatusBadge label={tk.status} tone="yellow" />
                    </View>
                    <Text style={styles.itemSub}>{tk.description}</Text>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.sectionTitle}>
              Customer Booking History ({customerRides.length})
            </Text>
            {customerRides.length === 0 ? (
              <Text style={styles.itemSub}>No bookings found in current state.</Text>
            ) : (
              <View style={styles.list}>
                {customerRides.map((r) => (
                  <View key={r.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={[styles.boldText, styles.flex1]}>
                        {r.id} · ₹{r.fare} ({r.paymentMode})
                      </Text>
                      <StatusBadge label={r.status} tone="gray" />
                    </View>
                    <Text style={styles.itemSub}>
                      {r.pickup} → {r.drop}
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
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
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
    gap: 6,
  },
  kvText: { fontSize: 12, color: COLORS.inkDark, flexShrink: 1 },
  emptyBox: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.textSubtle, fontWeight: '500' },
  walletText: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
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
  boldText: { fontSize: 12, fontWeight: '700', color: COLORS.inkDark },
});
