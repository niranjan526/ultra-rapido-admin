import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { type Href, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { FilterChips } from '../../components/ui/FilterChips';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS } from '../../theme/tokens';
import type { NotificationCategory } from '../../types/notification';
import { NOTIFICATION_CATEGORY_META } from '../../utils/notificationMeta';

const CATEGORY_OPTIONS: readonly ('All' | NotificationCategory)[] = [
  'All',
  'customer_registration',
  'rider_registration',
  'rider_verification',
  'ride_booking',
  'ride_cancellation',
  'ride_completion',
  'rider_reassignment',
  'route_pass',
  'distance_pass',
  'payment_update',
  'system_alert',
];

export default function NotificationsScreen() {
  const {
    notifications,
    unreadCount,
    backendConnected,
    realtimeConnected,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const router = useRouter();

  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | NotificationCategory>('All');
  const [search, setSearch] = useState('');

  const filtered = notifications.filter((n) => {
    const matchesRead =
      readFilter === 'all' || (readFilter === 'unread' ? !n.read : n.read);
    const matchesCat = categoryFilter === 'All' || n.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.message.toLowerCase().includes(q);
    return matchesRead && matchesCat && matchesQuery;
  });

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.banner}>
        <View style={styles.bannerHeader}>
          <Ionicons name="information-circle-outline" size={14} color={COLORS.textWarm} />
          <Text style={styles.bannerTitle}>
            {backendConnected ? 'REST API Connected' : 'Local Records & Action Feed'} ·{' '}
            {realtimeConnected ? 'WS Live' : 'WS Off'}
          </Text>
        </View>
        <Text style={styles.bannerText}>
          Alerts are generated strictly from active operational records and live session actions.
        </Text>
      </View>

      <AppCard>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text style={styles.title}>Notifications &amp; Alerts</Text>
            <Text style={styles.subtitle}>
              {unreadCount} unread of {notifications.length} total
            </Text>
          </View>
          {unreadCount > 0 ? (
            <AppButton
              label="Mark All Read"
              variant="primary"
              size="sm"
              onPress={() => markAllAsRead()}
              icon={<Ionicons name="checkmark-done" size={14} color={COLORS.inkDark} />}
            />
          ) : null}
        </View>

        <FilterChips
          options={['all', 'unread', 'read'] as const}
          selected={readFilter}
          onSelect={setReadFilter}
          formatLabel={(tab) =>
            tab === 'all'
              ? `All (${notifications.length})`
              : tab === 'unread'
              ? `Unread (${unreadCount})`
              : `Read (${notifications.length - unreadCount})`
          }
        />

        <AppInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search alerts..."
        />

        <FilterChips
          options={CATEGORY_OPTIONS}
          selected={categoryFilter}
          onSelect={setCategoryFilter}
          formatLabel={(cat) =>
            cat === 'All' ? 'All Categories' : NOTIFICATION_CATEGORY_META[cat].label
          }
        />

        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="notifications-off-outline" size={24} color={COLORS.textSubtle} />
            <Text style={styles.emptyText}>No notifications match the current filters.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filtered.map((item) => {
              const meta = NOTIFICATION_CATEGORY_META[item.category];
              return (
                <View
                  key={item.id}
                  style={[styles.notifCard, !item.read ? styles.notifCardUnread : null]}
                >
                  <View style={styles.notifTop}>
                    <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
                      <Ionicons name={meta.icon} size={15} color={meta.color} />
                    </View>
                    <View style={styles.flex1}>
                      <View style={styles.titleRow}>
                        {!item.read ? <View style={styles.unreadDot} /> : null}
                        <Text style={styles.notifTitle}>{item.title}</Text>
                      </View>
                      <View style={styles.metaRow}>
                        <StatusBadge label={meta.label} tone={meta.badgeTone} />
                        <Text style={styles.timeText}>{item.createdAt}</Text>
                      </View>
                      <Text style={styles.notifMsg}>{item.message}</Text>
                    </View>
                  </View>

                  <View style={styles.actionsRow}>
                    {!item.read ? (
                      <AppButton
                        label="Mark Read"
                        variant="outline"
                        size="sm"
                        onPress={() => markAsRead(item.id)}
                        icon={<Ionicons name="checkmark" size={13} color={COLORS.inkDark} />}
                      />
                    ) : null}
                    <AppButton
                      label="Open"
                      variant="dark"
                      size="sm"
                      onPress={() => {
                        markAsRead(item.id);
                        router.push(item.targetRoute as Href);
                      }}
                      icon={<Ionicons name="arrow-forward" size={13} color={COLORS.white} />}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22, gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  banner: {
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.warmBorder,
    backgroundColor: COLORS.warmTint,
    gap: 3,
  },
  bannerHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  bannerTitle: { flex: 1, fontSize: 12, fontWeight: '700', color: COLORS.textWarm },
  bannerText: { fontSize: 11, color: COLORS.textWarm, lineHeight: 16 },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.inkDark },
  subtitle: { fontSize: 12, color: COLORS.textMuted },
  emptyBox: { alignItems: 'center', paddingVertical: 24, gap: 6 },
  emptyText: { fontSize: 13, color: COLORS.textSubtle },
  list: { gap: 10 },
  notifCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: 10,
  },
  notifCardUnread: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  notifTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.blue },
  notifTitle: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.inkDark },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4 },
  timeText: { fontSize: 11, color: '#9CA3AF' },
  notifMsg: { fontSize: 12, color: COLORS.textMuted, marginTop: 4, lineHeight: 17 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
