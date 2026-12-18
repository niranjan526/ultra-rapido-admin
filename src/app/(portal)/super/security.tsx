import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { FilterChips } from '../../../components/ui/FilterChips';
import { StatusBadge, type BadgeTone } from '../../../components/ui/StatusBadge';
import { useAdmin } from '../../../context/AdminContext';
import { COLORS } from '../../../theme/tokens';
import type { SecurityEvent } from '../../../types/admin';

const EVENT_FILTERS: readonly ('All' | SecurityEvent['eventType'])[] = [
  'All',
  'Login Success',
  'Failed Login',
  'Role Change',
  'Permission Change',
  'Sensitive Action',
];

export default function SuperSecurityScreen() {
  const { securityEvents, auditLogs } = useAdmin();
  const [filter, setFilter] = useState<'All' | SecurityEvent['eventType']>('All');
  const [search, setSearch] = useState('');

  const filtered = securityEvents.filter((e) => {
    const matchesType = filter === 'All' || e.eventType === filter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      e.actorEmail.toLowerCase().includes(q) ||
      e.detail.toLowerCase().includes(q) ||
      e.ipOrDevice.toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  const failedCount = securityEvents.filter((e) => e.eventType === 'Failed Login').length;

  const badgeTone = (type: SecurityEvent['eventType']): BadgeTone => {
    if (type === 'Failed Login') return 'red';
    if (type === 'Login Success') return 'green';
    if (type === 'Sensitive Action') return 'yellow';
    return 'blue';
  };

  return (
    <SuperAdminGuard>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Failed Logins</Text>
            <Text style={styles.kpiValue}>{failedCount}</Text>
            <Text style={styles.itemSub}>Role elevation checks active</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Audited Actions</Text>
            <Text style={styles.kpiValue}>{auditLogs.length}</Text>
            <Text style={styles.itemSub}>Who · What · When ledger</Text>
          </View>
        </View>

        <AppCard>
          <Text style={styles.title}>Security Events &amp; Login History</Text>
          <Text style={styles.subtitle}>
            OTP logins, blocked elevation attempts, role &amp; permission changes
          </Text>

          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search actor email, IP, action..."
          />

          <FilterChips options={EVENT_FILTERS} selected={filter} onSelect={setFilter} />

          <View style={styles.list}>
            {filtered.map((evt) => (
              <View key={evt.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <Text style={[styles.itemTitle, styles.flex1]}>{evt.actorEmail}</Text>
                  <StatusBadge label={evt.eventType} tone={badgeTone(evt.eventType)} />
                </View>
                <Text style={styles.detailText}>{evt.detail}</Text>
                <Text style={styles.itemSub}>
                  {evt.ipOrDevice} · {evt.timestamp}
                </Text>
              </View>
            ))}
          </View>
        </AppCard>

        <AppCard>
          <Text style={styles.title}>Administrative Audit Trail</Text>
          <Text style={styles.subtitle}>Immutable log of governance mutations</Text>
          <View style={styles.list}>
            {auditLogs.map((log) => (
              <View key={log.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <Text style={[styles.itemTitle, styles.flex1]}>{log.actorName}</Text>
                  <StatusBadge
                    label={log.actorRole}
                    tone={log.actorRole === 'SUPER_ADMIN' ? 'yellow' : 'blue'}
                  />
                </View>
                <Text style={styles.detailText}>{log.action}</Text>
                <Text style={styles.itemSub}>
                  {log.target} · {log.timestamp}
                </Text>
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
  detailText: { fontSize: 12, color: COLORS.inkDark },
  itemSub: { fontSize: 11, color: COLORS.textSubtle },
});
