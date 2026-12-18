import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { FilterChips } from '../../components/ui/FilterChips';
import { StatusBadge, type BadgeTone } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { COLORS } from '../../theme/tokens';
import type { SafetyTicket } from '../../types/admin';

const TICKET_FILTERS: readonly ('All' | SafetyTicket['status'])[] = [
  'All',
  'Open',
  'Investigating',
  'Resolved',
];

export default function SafetySupportScreen() {
  const { safetyTickets, session, updateSafetyTicketStatus, assignSafetyTicket } = useAdmin();
  const [filter, setFilter] = useState<'All' | SafetyTicket['status']>('All');
  const [roleFilter, setRoleFilter] = useState<'All' | 'Customer' | 'Captain'>('All');

  const filtered = safetyTickets.filter(
    (t) =>
      (filter === 'All' || t.status === filter) &&
      (roleFilter === 'All' || t.reporterRole === roleFilter)
  );

  const severityTone = (severity: SafetyTicket['severity']): BadgeTone => {
    if (severity === 'SOS Critical') return 'red';
    if (severity === 'High') return 'yellow';
    return 'blue';
  };

  const statusTone = (status: SafetyTicket['status']): BadgeTone => {
    if (status === 'Resolved') return 'green';
    if (status === 'Investigating') return 'blue';
    return 'red';
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <AppCard>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text style={styles.title}>Safety, SOS &amp; Support</Text>
            <Text style={styles.subtitle}>Respond to live SOS triggers &amp; disputes</Text>
          </View>
          <View style={styles.sosPill}>
            <Ionicons name="warning-outline" size={14} color={COLORS.redDark} />
            <Text style={styles.sosCount}>
              {
                safetyTickets.filter(
                  (t) => t.severity === 'SOS Critical' && t.status !== 'Resolved'
                ).length
              }{' '}
              SOS active
            </Text>
          </View>
        </View>

        <FilterChips options={TICKET_FILTERS} selected={filter} onSelect={setFilter} />
        <FilterChips
          options={['All', 'Customer', 'Captain'] as const}
          selected={roleFilter}
          onSelect={setRoleFilter}
          formatLabel={(r) => (r === 'All' ? 'All Complaints' : `${r} Complaints`)}
        />

        <View style={styles.list}>
          {filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No safety tickets match the selected filter.</Text>
            </View>
          ) : null}
          {filtered.map((ticket) => (
            <View key={ticket.id} style={styles.itemCard}>
              <View style={styles.itemTop}>
                <View style={styles.flex1}>
                  <Text style={styles.itemTitle}>{ticket.id}</Text>
                  <Text style={styles.itemSub}>{ticket.createdAt}</Text>
                </View>
                <View style={styles.badgeRow}>
                  <StatusBadge label={ticket.severity} tone={severityTone(ticket.severity)} />
                  <StatusBadge label={ticket.status} tone={statusTone(ticket.status)} />
                </View>
              </View>

              <Text style={styles.reporterText}>
                <Text style={styles.bold}>{ticket.reporterName}</Text> ({ticket.reporterRole}) ·
                Ride <Text style={styles.bold}>{ticket.rideId}</Text>
              </Text>

              <View>
                <Text style={styles.category}>{ticket.category}</Text>
                <Text style={styles.desc}>{ticket.description}</Text>
                <Text style={styles.itemSub}>
                  Assigned: {ticket.assignedTo ?? 'Unassigned'}
                  {ticket.resolutionNote ? ` · Note: ${ticket.resolutionNote}` : ''}
                </Text>
              </View>

              {ticket.status !== 'Resolved' ? (
                <View style={styles.actionsRow}>
                  <AppButton
                    label="Assign to Me"
                    variant="outline"
                    size="sm"
                    onPress={() => assignSafetyTicket(ticket.id, session?.name ?? 'Ops Admin')}
                  />
                  {ticket.status === 'Open' ? (
                    <AppButton
                      label="Investigate"
                      variant="dark"
                      size="sm"
                      onPress={() => updateSafetyTicketStatus(ticket.id, 'Investigating')}
                      icon={<Ionicons name="search-outline" size={13} color={COLORS.white} />}
                    />
                  ) : null}
                  <AppButton
                    label="Mark Resolved"
                    variant="success"
                    size="sm"
                    onPress={() =>
                      updateSafetyTicketStatus(
                        ticket.id,
                        'Resolved',
                        `Resolved by ${session?.name ?? 'Admin'}`
                      )
                    }
                    icon={
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={13}
                        color={COLORS.greenDark}
                      />
                    }
                  />
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  sosPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sosCount: { fontSize: 12, fontWeight: '700', color: COLORS.redDark },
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
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: '#9CA3AF' },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    flexShrink: 1,
    gap: 4,
  },
  reporterText: { fontSize: 12, color: COLORS.inkDark },
  bold: { fontWeight: '700' },
  category: { fontSize: 13, fontWeight: '600', color: COLORS.inkDark },
  desc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, lineHeight: 17 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emptyBox: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.textSubtle, fontWeight: '500' },
});
