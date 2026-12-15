import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { InFrameModal } from '../../components/ui/InFrameModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAdmin } from '../../context/AdminContext';
import { COLORS } from '../../theme/tokens';

export default function ProfileScreen() {
  const { session, switchRole, logout } = useAdmin();
  const router = useRouter();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  if (!session) return null;

  const isSuperAdmin = session.role === 'SUPER_ADMIN';
  const initials = session.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard>
          <View style={styles.header}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.name}>{session.name}</Text>
              <Text style={styles.email}>{session.email}</Text>
              <View style={styles.badgeWrap}>
                <StatusBadge
                  label={isSuperAdmin ? 'SUPER ADMIN' : 'CITY OPS ADMIN'}
                  tone={isSuperAdmin ? 'yellow' : 'blue'}
                />
              </View>
            </View>
          </View>

          <View style={styles.detailGrid}>
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>MOBILE</Text>
              <Text style={styles.detailValue}>{session.phone}</Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>ZONE</Text>
              <Text style={styles.detailValue}>{session.zone}</Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>ACCOUNT TIER</Text>
              <Text style={styles.detailValue}>{session.accountRole}</Text>
            </View>
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>SESSION ISSUED</Text>
              <Text style={styles.detailValue}>
                {new Date(session.issuedAt).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            {session.accountRole === 'SUPER_ADMIN' ? (
              <AppButton
                label={`Switch to ${isSuperAdmin ? 'Admin' : 'Super Admin'}`}
                variant="outline"
                size="lg"
                onPress={() => switchRole(isSuperAdmin ? 'ADMIN' : 'SUPER_ADMIN')}
                icon={<Ionicons name="swap-horizontal" size={16} color={COLORS.inkDark} />}
              />
            ) : null}
            {isSuperAdmin ? (
              <AppButton
                label="Platform Settings"
                variant="primary"
                size="lg"
                onPress={() => router.push('/super/settings')}
                icon={<Ionicons name="settings-outline" size={16} color={COLORS.inkDark} />}
              />
            ) : null}
            <AppButton
              label="Sign Out"
              variant="danger"
              size="lg"
              onPress={() => setConfirmSignOut(true)}
              icon={<Ionicons name="log-out-outline" size={16} color={COLORS.red} />}
            />
          </View>
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        variant="bottom-sheet"
      >
        <Text style={styles.sheetTitle}>Sign Out of Portal?</Text>
        <Text style={styles.sheetDesc}>
          {session.name} ({session.email}) will be signed out and returned to the login screen.
        </Text>
        <AppButton
          label="Confirm Sign Out"
          variant="danger"
          size="lg"
          onPress={() => {
            setConfirmSignOut(false);
            logout();
            router.replace('/login' as never);
          }}
        />
        <AppButton
          label="Cancel"
          variant="outline"
          size="lg"
          onPress={() => setConfirmSignOut(false)}
        />
      </InFrameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, position: 'relative' },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 22 },
  flex1: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.brandYellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.inkDark },
  name: { fontSize: 17, fontWeight: '700', color: COLORS.inkDark, flexShrink: 1 },
  email: { fontSize: 12, color: COLORS.textMuted, flexShrink: 1 },
  badgeWrap: { marginTop: 6 },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  detailCell: { width: '47%', minWidth: 120, flexGrow: 1 },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textSubtle },
  detailValue: { fontSize: 12, fontWeight: '600', color: COLORS.inkDark, marginTop: 2 },
  actions: { gap: 10, marginTop: 4 },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: COLORS.inkDark },
  sheetDesc: { fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },
});
