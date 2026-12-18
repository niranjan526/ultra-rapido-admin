import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { FilterChips } from '../../../components/ui/FilterChips';
import { InFrameModal } from '../../../components/ui/InFrameModal';
import { StatusBadge, type BadgeTone } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { useNotifications } from '../../../context/NotificationContext';
import { COLORS } from '../../../theme/tokens';
import type { PaymentTransaction, PayoutRequest } from '../../../types/admin';

const TXN_FILTERS: readonly ('All' | PaymentTransaction['status'])[] = [
  'All',
  'Completed',
  'Pending',
  'Refunded',
  'Held',
];

export default function FinancePayoutsScreen() {
  const {
    payouts,
    captains,
    rides,
    routePasses,
    distancePasses,
    commissionRules,
    transactions,
    updatePayoutStatus,
  } = useAdmin();
  const { confirmAction } = useNotifications();
  const [txnFilter, setTxnFilter] = useState<'All' | PaymentTransaction['status']>('All');
  const [selectedTxn, setSelectedTxn] = useState<PaymentTransaction | null>(null);

  const totalDisbursed = payouts
    .filter((p) => p.status === 'Processed')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);
  const driverPassCount = captains.filter((c) => c.driverPassActive).length;
  const completedFareVolume = rides
    .filter((r) => r.status === 'Completed')
    .reduce((sum, r) => sum + r.fare, 0);
  const passSalesRevenue =
    routePasses.reduce((sum, p) => sum + p.price, 0) +
    distancePasses.reduce((sum, p) => sum + p.price, 0);
  const avgComm =
    commissionRules.reduce((s, r) => s + r.commissionPct, 0) /
    Math.max(commissionRules.length, 1);
  const commissionCollected = Math.round((completedFareVolume * avgComm) / 100);
  const refundTotal = transactions
    .filter((t) => t.kind === 'Refund' || t.status === 'Refunded')
    .reduce((sum, t) => sum + t.amount, 0);

  const filteredTxns = transactions.filter(
    (t) => txnFilter === 'All' || t.status === txnFilter
  );

  const badgeTone = (status: string): BadgeTone => {
    if (status === 'Processed' || status === 'Completed') return 'green';
    if (status === 'Pending') return 'yellow';
    if (status === 'Refunded') return 'blue';
    return 'red';
  };

  const handlePayoutAction = (req: PayoutRequest, nextStatus: PayoutRequest['status']) => {
    confirmAction({
      title: `${nextStatus === 'Processed' ? 'Release' : 'Hold'} Payout ${req.id}?`,
      message:
        nextStatus === 'Processed'
          ? `Confirm UPI disbursement of ₹${req.amount.toLocaleString()} to ${req.captainName} (${req.upiId})?`
          : `Place payout request ${req.id} (₹${req.amount.toLocaleString()} for ${req.captainName}) on Hold?`,
      confirmLabel: nextStatus === 'Processed' ? 'Release UPI' : 'Hold Payout',
      tone: nextStatus === 'Held' ? 'danger' : 'primary',
      onConfirm: () => updatePayoutStatus(req.id, nextStatus),
    });
  };

  return (
    <SuperAdminGuard>
      <View style={styles.screen}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Pending Payouts</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: COLORS.amberBg }]}>
                  <Ionicons name="wallet-outline" size={15} color={COLORS.amberText} />
                </View>
              </View>
              <Text style={styles.kpiValue}>₹{pendingAmount.toLocaleString()}</Text>
              <Text style={styles.kpiSub}>Awaiting UPI sign-off</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Disbursed Today</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: COLORS.greenBg }]}>
                  <Ionicons name="checkmark-circle-outline" size={15} color={COLORS.greenDark} />
                </View>
              </View>
              <Text style={styles.kpiValue}>₹{totalDisbursed.toLocaleString()}</Text>
              <Text style={styles.kpiSub}>Settled to Captain UPI</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Pass &amp; Driver Rev</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: COLORS.blueBg }]}>
                  <Ionicons name="ticket-outline" size={15} color={COLORS.blueDark} />
                </View>
              </View>
              <Text style={styles.kpiValue}>
                ₹{(passSalesRevenue + driverPassCount * 29).toLocaleString()}
              </Text>
              <Text style={styles.kpiSub}>
                Pass ₹{passSalesRevenue.toLocaleString()} · {driverPassCount} Driver Passes
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Commission &amp; Refunds</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: COLORS.purpleBg }]}>
                  <Ionicons name="receipt-outline" size={15} color={COLORS.purpleText} />
                </View>
              </View>
              <Text style={styles.kpiValue}>₹{commissionCollected.toLocaleString()}</Text>
              <Text style={styles.kpiSub}>Refunds: ₹{refundTotal.toLocaleString()}</Text>
            </View>
          </View>

          <AppCard>
            <View>
              <Text style={styles.title}>Captain UPI Payout Queue</Text>
              <Text style={styles.subtitle}>Approve or hold instant Captain UPI withdrawals</Text>
            </View>

            <View style={styles.list}>
              {payouts.map((req) => (
                <View key={req.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex1}>
                      <Text style={styles.itemTitle}>
                        {req.id} · {req.captainName}
                      </Text>
                      <Text style={styles.upiText}>{req.upiId}</Text>
                    </View>
                    <StatusBadge label={req.status} tone={badgeTone(req.status)} />
                  </View>

                  <View style={styles.kvRow}>
                    <Text style={styles.itemSub}>
                      {req.tripsCount} trips · {req.requestedAt}
                    </Text>
                    <Text style={styles.amountText}>₹{req.amount.toLocaleString()}</Text>
                  </View>

                  <View style={styles.actionsRow}>
                    {req.status !== 'Processed' ? (
                      <AppButton
                        label="Release UPI"
                        variant="success"
                        size="sm"
                        onPress={() => handlePayoutAction(req, 'Processed')}
                        icon={
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={13}
                            color={COLORS.greenDark}
                          />
                        }
                      />
                    ) : null}
                    {req.status === 'Pending' ? (
                      <AppButton
                        label="Hold"
                        variant="danger"
                        size="sm"
                        onPress={() => handlePayoutAction(req, 'Held')}
                        icon={<Ionicons name="pause-circle-outline" size={13} color={COLORS.red} />}
                      />
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </AppCard>

          <AppCard>
            <View>
              <Text style={styles.title}>Payments, Transactions &amp; Refunds</Text>
              <Text style={styles.subtitle}>
                Customer payments, pass purchases, payouts &amp; refunds
              </Text>
            </View>

            <FilterChips options={TXN_FILTERS} selected={txnFilter} onSelect={setTxnFilter} />

            <View style={styles.list}>
              {filteredTxns.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>No transactions match the selected filter.</Text>
                </View>
              ) : null}
              {filteredTxns.map((txn) => (
                <View key={txn.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.flex1}>
                      <Text style={styles.itemTitle}>
                        {txn.id} · {txn.kind}
                      </Text>
                      <Text style={styles.itemSub}>
                        {txn.partyName} · Ref: {txn.referenceId}
                      </Text>
                    </View>
                    <StatusBadge label={txn.status} tone={badgeTone(txn.status)} />
                  </View>

                  <View style={styles.kvRow}>
                    <Text style={styles.itemSub}>
                      {txn.mode} · {txn.timestamp}
                    </Text>
                    <Text style={styles.amountSmall}>₹{txn.amount.toLocaleString()}</Text>
                  </View>

                  <View style={styles.actionsRow}>
                    <AppButton
                      label="View Details"
                      variant="outline"
                      size="sm"
                      onPress={() => setSelectedTxn(txn)}
                      icon={<Ionicons name="eye-outline" size={13} color={COLORS.inkDark} />}
                    />
                  </View>
                </View>
              ))}
            </View>
          </AppCard>
        </ScrollView>

        <InFrameModal
          visible={Boolean(selectedTxn)}
          onClose={() => setSelectedTxn(null)}
          variant="center"
          testID="transaction-details-modal"
        >
          {selectedTxn ? (
            <>
              <View style={styles.modalHeader}>
                <View style={styles.flex1}>
                  <Text style={styles.modalTitle}>Transaction {selectedTxn.id}</Text>
                  <Text style={styles.subtitle}>{selectedTxn.timestamp}</Text>
                </View>
                <AppButton
                  label="Close"
                  variant="outline"
                  size="sm"
                  onPress={() => setSelectedTxn(null)}
                />
              </View>

              <View style={styles.detailGrid}>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>CATEGORY</Text>
                  <Text style={styles.detailValue}>{selectedTxn.kind}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>REFERENCE</Text>
                  <Text style={styles.detailValue}>{selectedTxn.referenceId}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>PARTY</Text>
                  <Text style={styles.detailValue}>{selectedTxn.partyName}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>AMOUNT &amp; MODE</Text>
                  <Text style={styles.detailValue}>
                    ₹{selectedTxn.amount.toLocaleString()} ({selectedTxn.mode})
                  </Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>STATUS</Text>
                  <Text style={styles.detailValue}>{selectedTxn.status}</Text>
                </View>
                {selectedTxn.refundReason ? (
                  <View style={styles.detailCell}>
                    <Text style={styles.detailLabel}>REFUND NOTE</Text>
                    <Text style={styles.detailValue}>{selectedTxn.refundReason}</Text>
                  </View>
                ) : null}
              </View>
            </>
          ) : null}
        </InFrameModal>
      </View>
    </SuperAdminGuard>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, position: 'relative' },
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
  itemTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  upiText: { fontSize: 11, color: COLORS.textMuted, fontFamily: 'monospace' },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
  kvRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.textSubtle, fontWeight: '500' },
  amountText: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  amountSmall: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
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
});
