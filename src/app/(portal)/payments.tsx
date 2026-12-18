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
import { canAdminAccessModule } from '../../services/dashboardApiService';
import { COLORS } from '../../theme/tokens';
import type { PaymentTransaction, PayoutRequest } from '../../types/admin';

const TXN_FILTERS: readonly ('All' | PaymentTransaction['status'])[] = [
  'All',
  'Completed',
  'Pending',
  'Disputed',
  'Refunded',
  'Held',
];

export default function AdminPaymentsScreen() {
  const {
    session,
    adminUsers,
    captains,
    payouts,
    transactions,
    updatePayoutStatus,
    recordDriverPenalty,
    resolvePaymentDispute,
  } = useAdmin();
  const { confirmAction } = useNotifications();
  const [txnFilter, setTxnFilter] = useState<'All' | PaymentTransaction['status']>('All');
  const [selectedTxn, setSelectedTxn] = useState<PaymentTransaction | null>(null);
  const [penaltyCaptain, setPenaltyCaptain] = useState(captains[0]?.name ?? 'G Lalith Sarwan');
  const [penaltyAmount, setPenaltyAmount] = useState('50');
  const [penaltyReason, setPenaltyReason] = useState('Fixed pass trip absence / late arrival');

  if (!canAdminAccessModule(session, 'payments', adminUsers)) {
    return (
      <View style={styles.guardBox}>
        <AppCard>
          <Text style={styles.title}>Access Restricted</Text>
          <Text style={styles.subtitle}>
            Your Admin permission scope does not allow access to Payments &amp; Payouts.
          </Text>
        </AppCard>
      </View>
    );
  }

  const pendingPayoutsTotal = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((s, p) => s + p.amount, 0);
  const penaltyTotal = transactions
    .filter((t) => t.kind === 'Penalty Deduction')
    .reduce((s, t) => s + t.amount, 0);
  const refundTotal = transactions
    .filter((t) => t.kind === 'Refund' || t.status === 'Refunded')
    .reduce((s, t) => s + t.amount, 0);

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
          ? `Confirm payout of ₹${req.amount.toLocaleString()} (includes ₹${req.passFixedEarnings} pass earnings minus ₹${req.penaltyDeduction} penalties) to ${req.captainName}?`
          : `Hold payout ${req.id} for ${req.captainName}?`,
      confirmLabel: nextStatus === 'Processed' ? 'Release UPI' : 'Hold Payout',
      tone: nextStatus === 'Held' ? 'danger' : 'primary',
      onConfirm: () => updatePayoutStatus(req.id, nextStatus),
    });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Pending Payouts</Text>
            <Text style={styles.kpiValue}>₹{pendingPayoutsTotal.toLocaleString()}</Text>
            <Text style={styles.itemSub}>Driver UPI queue</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Penalties / Refunds</Text>
            <Text style={styles.kpiValue}>
              ₹{penaltyTotal} / ₹{refundTotal}
            </Text>
            <Text style={styles.itemSub}>Separate statement items</Text>
          </View>
        </View>

        <AppCard>
          <Text style={styles.title}>Driver Payouts &amp; Penalty Deductions</Text>
          <Text style={styles.subtitle}>
            Normal rides + fixed-pass per-ride payouts, minus substitute penalty deductions
          </Text>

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

                <View style={styles.statementBox}>
                  <Text style={styles.itemSub}>
                    Trips: {req.tripsCount} · Pass Fixed Payout: ₹{req.passFixedEarnings}
                  </Text>
                  <Text style={[styles.itemSub, req.penaltyDeduction > 0 ? { color: COLORS.red } : null]}>
                    Penalty Deduction: -₹{req.penaltyDeduction}
                  </Text>
                </View>

                <View style={styles.kvRow}>
                  <Text style={styles.itemSub}>{req.requestedAt}</Text>
                  <Text style={styles.amountText}>Net ₹{req.amount.toLocaleString()}</Text>
                </View>

                <View style={styles.actionsRow}>
                  {req.status !== 'Processed' ? (
                    <AppButton
                      label="Release UPI"
                      variant="success"
                      size="sm"
                      onPress={() => handlePayoutAction(req, 'Processed')}
                    />
                  ) : null}
                  {req.status === 'Pending' ? (
                    <AppButton
                      label="Hold"
                      variant="danger"
                      size="sm"
                      onPress={() => handlePayoutAction(req, 'Held')}
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>

          <View style={styles.penaltyBox}>
            <Text style={styles.sectionTitle}>Log Driver Penalty Deduction</Text>
            <FilterChips
              options={captains.slice(0, 3).map((c) => c.name)}
              selected={penaltyCaptain}
              onSelect={setPenaltyCaptain}
            />
            <View style={styles.twoCol}>
              <AppInput
                label="Penalty (₹)"
                value={penaltyAmount}
                onChangeText={setPenaltyAmount}
                keyboardType="numeric"
                containerStyle={styles.halfCol}
              />
              <AppInput
                label="Reason"
                value={penaltyReason}
                onChangeText={setPenaltyReason}
                containerStyle={styles.halfCol}
              />
            </View>
            <AppButton
              label="Apply Penalty Entry"
              variant="danger"
              size="sm"
              onPress={() =>
                confirmAction({
                  title: `Deduct ₹${penaltyAmount} Penalty?`,
                  message: `Record ₹${penaltyAmount} penalty deduction on ${penaltyCaptain}'s statement (${penaltyReason})?`,
                  confirmLabel: 'Confirm Deduction',
                  tone: 'danger',
                  onConfirm: () =>
                    recordDriverPenalty(
                      penaltyCaptain,
                      Math.max(10, Number(penaltyAmount) || 50),
                      penaltyReason
                    ),
                })
              }
            />
          </View>
        </AppCard>

        <AppCard>
          <Text style={styles.title}>Payments, Wallet, Refunds &amp; Disputes</Text>
          <Text style={styles.subtitle}>
            Customer payments, pass purchases, wallet credits, refunds &amp; double-charge disputes
          </Text>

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
                    label="Details"
                    variant="outline"
                    size="sm"
                    onPress={() => setSelectedTxn(txn)}
                    icon={<Ionicons name="eye-outline" size={13} color={COLORS.inkDark} />}
                  />
                  {txn.status === 'Disputed' ? (
                    <AppButton
                      label="Resolve & Refund"
                      variant="danger"
                      size="sm"
                      onPress={() =>
                        confirmAction({
                          title: `Refund Disputed Payment ${txn.id}?`,
                          message: `Issue refund of ₹${txn.amount} to ${txn.partyName} for double-charge/failed payment dispute?`,
                          confirmLabel: 'Confirm Refund',
                          tone: 'danger',
                          onConfirm: () =>
                            resolvePaymentDispute(txn.id, 'Dispute verified · Refund issued'),
                        })
                      }
                    />
                  ) : null}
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
        testID="admin-txn-modal"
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
                <Text style={styles.detailLabel}>TYPE</Text>
                <Text style={styles.detailValue}>{selectedTxn.kind}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>PARTY</Text>
                <Text style={styles.detailValue}>{selectedTxn.partyName}</Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>AMOUNT</Text>
                <Text style={styles.detailValue}>
                  ₹{selectedTxn.amount} ({selectedTxn.mode})
                </Text>
              </View>
              <View style={styles.detailCell}>
                <Text style={styles.detailLabel}>STATUS</Text>
                <Text style={styles.detailValue}>{selectedTxn.status}</Text>
              </View>
            </View>
            {selectedTxn.refundReason || selectedTxn.disputeNote ? (
              <Text style={styles.itemSub}>
                Note: {selectedTxn.refundReason || selectedTxn.disputeNote}
              </Text>
            ) : null}
          </>
        ) : null}
      </InFrameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, position: 'relative' },
  guardBox: { flex: 1, padding: 12, justifyContent: 'center' },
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
  kpiValue: { fontSize: 17, fontWeight: '700', color: COLORS.inkDark },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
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
  statementBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 2,
  },
  kvRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  amountText: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  amountSmall: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  penaltyBox: {
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    backgroundColor: COLORS.redBg,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  halfCol: { width: '47%', minWidth: 120, flexGrow: 1 },
  emptyBox: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.textSubtle, fontWeight: '500' },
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
