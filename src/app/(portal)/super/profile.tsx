import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SuperAdminGuard } from '../../../components/SuperAdminGuard';
import { PasswordRules } from '../../../components/auth/PasswordRules';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppInput } from '../../../components/ui/AppInput';
import { FilterChips } from '../../../components/ui/FilterChips';
import { InFrameModal } from '../../../components/ui/InFrameModal';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAuth } from '../../../context/AuthContext';
import { COLORS } from '../../../theme/tokens';
import type { ProfileNotificationPrefs, SuperSecurityPrefs } from '../../../types/auth';
import { evaluatePasswordStrength } from '../../../utils/authValidation';

type SuperProfileTab = 'profile' | 'security' | 'prefs';

export default function SuperAdminProfileScreen() {
  const { session, updateProfile, changePassword, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<SuperProfileTab>('profile');
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(session?.name ?? '');
  const [phone, setPhone] = useState(session?.phone ?? '');
  const [zone, setZone] = useState(session?.zone ?? 'All Cities');
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [securityMsg, setSecurityMsg] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(session?.twoFactorEnabled ?? true);
  const [secPrefs, setSecPrefs] = useState<SuperSecurityPrefs>(
    session?.superSecurityPrefs ?? {
      failedLoginAlerts: true,
      roleMutationAlerts: true,
      sensitiveActionConfirm: true,
    }
  );
  const [notifPrefs, setNotifPrefs] = useState<ProfileNotificationPrefs>(
    session?.notificationPrefs ?? {
      rideAlerts: true,
      passAlerts: true,
      sosEscalations: true,
      substituteEvents: true,
    }
  );
  const [defaultConsole, setDefaultConsole] = useState<'Executive Analytics' | 'Finance' | 'Security'>(
    'Executive Analytics'
  );

  if (!session) return null;

  const initials = session.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const strength = evaluatePasswordStrength(newPassword);

  const persistPrefs = async (
    next2fa: boolean,
    nextSec: SuperSecurityPrefs,
    nextNotif: ProfileNotificationPrefs
  ) => {
    await updateProfile({
      name: session.name,
      phone: session.phone,
      zone: session.zone,
      twoFactorEnabled: next2fa,
      superSecurityPrefs: nextSec,
      notificationPrefs: nextNotif,
    });
  };

  const handleSaveProfile = async () => {
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) {
      setProfileMsg({ tone: 'error', message: 'Provide a valid full name and 10-digit mobile.' });
      return;
    }
    setSaving(true);
    try {
      const res = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        zone: zone.trim() || 'All Cities',
        twoFactorEnabled,
        superSecurityPrefs: secPrefs,
        notificationPrefs: notifPrefs,
      });
      setProfileMsg({ tone: res.ok ? 'success' : 'error', message: res.message });
      if (res.ok) setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setSecurityMsg(null);
    if (!currentPassword) {
      setSecurityMsg({ tone: 'error', message: 'Current password is required.' });
      return;
    }
    if (!strength.isValid) {
      setSecurityMsg({ tone: 'error', message: 'New password does not meet strength rules.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityMsg({ tone: 'error', message: 'Confirm password does not match.' });
      return;
    }
    setChangingPass(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setSecurityMsg({ tone: res.ok ? 'success' : 'error', message: res.message });
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <SuperAdminGuard>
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
                  <StatusBadge label="SUPER ADMIN ACCOUNT" tone="yellow" />
                </View>
              </View>
            </View>

            <FilterChips
              options={['profile', 'security', 'prefs'] as const}
              selected={tab}
              onSelect={setTab}
              formatLabel={(t) =>
                t === 'profile' ? 'Profile' : t === 'security' ? 'Security & Logins' : 'Preferences'
              }
            />

            {tab === 'profile' ? (
              <>
                {profileMsg ? (
                  <View
                    style={[
                      styles.banner,
                      profileMsg.tone === 'success' ? styles.bannerOk : styles.bannerErr,
                    ]}
                  >
                    <Text
                      style={profileMsg.tone === 'success' ? styles.bannerTextOk : styles.bannerTextErr}
                    >
                      {profileMsg.message}
                    </Text>
                  </View>
                ) : null}

                {!editing ? (
                  <>
                    <View style={styles.detailGrid}>
                      <View style={styles.detailCell}>
                        <Text style={styles.detailLabel}>EMAIL</Text>
                        <Text style={styles.detailValue}>{session.email}</Text>
                      </View>
                      <View style={styles.detailCell}>
                        <Text style={styles.detailLabel}>MOBILE</Text>
                        <Text style={styles.detailValue}>{session.phone}</Text>
                      </View>
                      <View style={styles.detailCell}>
                        <Text style={styles.detailLabel}>COVERAGE</Text>
                        <Text style={styles.detailValue}>{session.zone}</Text>
                      </View>
                      <View style={styles.detailCell}>
                        <Text style={styles.detailLabel}>SESSION ISSUED</Text>
                        <Text style={styles.detailValue}>
                          {new Date(session.issuedAt).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>

                    <AppButton
                      label="Edit Super Admin Profile"
                      variant="primary"
                      size="lg"
                      onPress={() => {
                        setName(session.name);
                        setPhone(session.phone);
                        setZone(session.zone);
                        setProfileMsg(null);
                        setEditing(true);
                      }}
                      icon={<Ionicons name="create-outline" size={16} color={COLORS.inkDark} />}
                    />
                  </>
                ) : (
                  <View style={styles.formStack}>
                    <AppInput
                      label="Full Name"
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                    />
                    <AppInput
                      label="Mobile Number"
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                    />
                    <AppInput
                      label="Governance Coverage"
                      value={zone}
                      onChangeText={setZone}
                      autoCapitalize="words"
                    />
                    <View style={styles.rowActions}>
                      <AppButton
                        label="Cancel"
                        variant="outline"
                        size="sm"
                        onPress={() => setEditing(false)}
                        style={styles.flex1}
                      />
                      <AppButton
                        label="Save Profile"
                        variant="primary"
                        size="sm"
                        loading={saving}
                        onPress={handleSaveProfile}
                        style={styles.flex1}
                      />
                    </View>
                  </View>
                )}
              </>
            ) : null}

            {tab === 'security' ? (
              <View style={styles.formStack}>
                <Text style={styles.sectionTitle}>Security Preferences</Text>
                <View style={styles.toggleCard}>
                  <View style={styles.flex1}>
                    <Text style={styles.rowTitle}>Mandatory OTP Two-Step Verification</Text>
                    <Text style={styles.rowSub}>Protect Super Admin privileges on every sign-in</Text>
                  </View>
                  <Switch
                    value={twoFactorEnabled}
                    onValueChange={(next) => {
                      setTwoFactorEnabled(next);
                      void persistPrefs(next, secPrefs, notifPrefs);
                    }}
                    trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                    thumbColor={COLORS.inkDark}
                  />
                </View>

                {(
                  [
                    { key: 'failedLoginAlerts', label: 'Notify on Failed Login Attempts' },
                    { key: 'roleMutationAlerts', label: 'Alert on Role / Permission Edits' },
                    { key: 'sensitiveActionConfirm', label: 'Require Confirm Dialog on Payout/Suspend' },
                  ] as const
                ).map((item) => (
                  <View key={item.key} style={styles.toggleCard}>
                    <Text style={styles.rowTitle}>{item.label}</Text>
                    <Switch
                      value={secPrefs[item.key]}
                      onValueChange={() => {
                        const next = { ...secPrefs, [item.key]: !secPrefs[item.key] };
                        setSecPrefs(next);
                        void persistPrefs(twoFactorEnabled, next, notifPrefs);
                      }}
                      trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                      thumbColor={COLORS.inkDark}
                    />
                  </View>
                ))}

                <Text style={styles.sectionTitle}>Change Password</Text>
                {securityMsg ? (
                  <View
                    style={[
                      styles.banner,
                      securityMsg.tone === 'success' ? styles.bannerOk : styles.bannerErr,
                    ]}
                  >
                    <Text
                      style={
                        securityMsg.tone === 'success' ? styles.bannerTextOk : styles.bannerTextErr
                      }
                    >
                      {securityMsg.message}
                    </Text>
                  </View>
                ) : null}
                <AppInput
                  label="Current Password"
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  isPassword
                />
                <AppInput
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  isPassword
                />
                <PasswordRules strength={strength} />
                <AppInput
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  isPassword
                />
                <AppButton
                  label="Update Super Admin Password"
                  variant="dark"
                  size="lg"
                  loading={changingPass}
                  onPress={handleChangePassword}
                />

                <Text style={styles.sectionTitle}>Personal Login History</Text>
                {(session.loginHistory ?? []).map((entry) => (
                  <View key={entry.id} style={styles.historyCard}>
                    <View style={styles.historyTop}>
                      <Text style={styles.rowTitle}>{entry.device}</Text>
                      <StatusBadge label={entry.status} tone="green" />
                    </View>
                    <Text style={styles.rowSub}>
                      {entry.location} · {entry.method} · {entry.timestamp}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {tab === 'prefs' ? (
              <View style={styles.formStack}>
                <Text style={styles.sectionTitle}>Notification Preferences</Text>
                {(
                  [
                    { key: 'sosEscalations', label: 'Escalated SOS & Security Alerts' },
                    { key: 'passAlerts', label: 'Pass Revenue & Policy Digests' },
                    { key: 'substituteEvents', label: 'System-Wide Dispatch Anomalies' },
                    { key: 'rideAlerts', label: 'Payout Queue Summary Alerts' },
                  ] as const
                ).map((item) => (
                  <View key={item.key} style={styles.toggleCard}>
                    <Text style={styles.rowTitle}>{item.label}</Text>
                    <Switch
                      value={notifPrefs[item.key]}
                      onValueChange={() => {
                        const next = { ...notifPrefs, [item.key]: !notifPrefs[item.key] };
                        setNotifPrefs(next);
                        void persistPrefs(twoFactorEnabled, secPrefs, next);
                      }}
                      trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                      thumbColor={COLORS.inkDark}
                    />
                  </View>
                ))}

                <Text style={styles.sectionTitle}>Personal Default Landing View</Text>
                <FilterChips
                  options={['Executive Analytics', 'Finance', 'Security'] as const}
                  selected={defaultConsole}
                  onSelect={setDefaultConsole}
                />
              </View>
            ) : null}

            <View style={styles.signOutWrap}>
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
          <Text style={styles.sheetTitle}>Sign Out of Super Admin Session?</Text>
          <Text style={styles.sheetDesc}>
            {session.name} ({session.email}) will be signed out cleanly inside this mobile frame.
          </Text>
          <AppButton
            label="Confirm Sign Out"
            variant="danger"
            size="lg"
            onPress={() => {
              setConfirmSignOut(false);
              void logout();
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
    </SuperAdminGuard>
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
  formStack: { gap: 10 },
  rowActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.inkDark, marginTop: 4 },
  banner: { padding: 10, borderRadius: 10, borderWidth: 1 },
  bannerOk: { backgroundColor: COLORS.greenBg, borderColor: COLORS.greenBorder },
  bannerErr: { backgroundColor: COLORS.redBg, borderColor: COLORS.redBorder },
  bannerTextOk: { fontSize: 12, fontWeight: '600', color: COLORS.greenDark },
  bannerTextErr: { fontSize: 12, fontWeight: '600', color: COLORS.red },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
  },
  rowTitle: { fontSize: 13, fontWeight: '600', color: COLORS.inkDark, flexShrink: 1 },
  rowSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  historyCard: {
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    gap: 4,
  },
  historyTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  signOutWrap: { marginTop: 6 },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: COLORS.inkDark },
  sheetDesc: { fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },
});
