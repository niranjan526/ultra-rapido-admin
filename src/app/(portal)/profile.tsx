import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { PasswordRules } from '../../components/auth/PasswordRules';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { FilterChips } from '../../components/ui/FilterChips';
import { InFrameModal } from '../../components/ui/InFrameModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { COLORS } from '../../theme/tokens';
import type { ProfileNotificationPrefs } from '../../types/auth';
import { evaluatePasswordStrength } from '../../utils/authValidation';

type ProfileTab = 'profile' | 'security' | 'prefs';

export default function AdminProfileScreen() {
  const { session, updateProfile, changePassword, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<ProfileTab>('profile');
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  // Edit profile form
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(session?.name ?? '');
  const [phone, setPhone] = useState(session?.phone ?? '');
  const [zone, setZone] = useState(session?.zone ?? 'Hyderabad');
  const [photoUrl, setPhotoUrl] = useState(session?.photoUrl ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Security & password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [securityFeedback, setSecurityFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    session?.twoFactorEnabled ?? true
  );

  // Personal notification & workspace preferences
  const [notifPrefs, setNotifPrefs] = useState<ProfileNotificationPrefs>(
    session?.notificationPrefs ?? {
      rideAlerts: true,
      passAlerts: true,
      sosEscalations: true,
      substituteEvents: true,
    }
  );
  const [defaultLanding, setDefaultLanding] = useState<'Overview' | 'Rides' | 'Passes'>('Overview');

  if (!session) return null;

  const initials = session.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async () => {
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) {
      setProfileFeedback({
        tone: 'error',
        message: 'Enter a valid full name and 10-digit mobile number.',
      });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        zone: zone.trim() || session.zone,
        photoUrl: photoUrl.trim() || undefined,
        twoFactorEnabled,
        notificationPrefs: notifPrefs,
      });
      setProfileFeedback({
        tone: res.ok ? 'success' : 'error',
        message: res.message,
      });
      if (res.ok) setEditing(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleTwoFactor = async (next: boolean) => {
    setTwoFactorEnabled(next);
    await updateProfile({
      name: session.name,
      phone: session.phone,
      zone: session.zone,
      photoUrl: session.photoUrl,
      twoFactorEnabled: next,
      notificationPrefs: notifPrefs,
    });
  };

  const handleTogglePref = async (key: keyof ProfileNotificationPrefs) => {
    const nextPrefs = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(nextPrefs);
    await updateProfile({
      name: session.name,
      phone: session.phone,
      zone: session.zone,
      photoUrl: session.photoUrl,
      twoFactorEnabled,
      notificationPrefs: nextPrefs,
    });
  };

  const passwordStrength = evaluatePasswordStrength(newPassword);

  const handleChangePassword = async () => {
    setSecurityFeedback(null);
    if (!currentPassword) {
      setSecurityFeedback({ tone: 'error', message: 'Current password is required.' });
      return;
    }
    if (!passwordStrength.isValid) {
      setSecurityFeedback({
        tone: 'error',
        message: 'New password must meet all complexity requirements.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityFeedback({ tone: 'error', message: 'New passwords do not match.' });
      return;
    }
    setChangingPassword(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setSecurityFeedback({
        tone: res.ok ? 'success' : 'error',
        message: res.message,
      });
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard>
          <View style={styles.header}>
            {session.photoUrl ? (
              <Image source={{ uri: session.photoUrl }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={styles.flex1}>
              <Text style={styles.name}>{session.name}</Text>
              <Text style={styles.email}>{session.email}</Text>
              <View style={styles.badgeWrap}>
                <StatusBadge label="CITY OPS ADMIN" tone="blue" />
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
              {profileFeedback ? (
                <View
                  style={[
                    styles.banner,
                    profileFeedback.tone === 'success' ? styles.bannerSuccess : styles.bannerError,
                  ]}
                >
                  <Text
                    style={
                      profileFeedback.tone === 'success' ? styles.bannerTextOk : styles.bannerTextErr
                    }
                  >
                    {profileFeedback.message}
                  </Text>
                </View>
              ) : null}

              {!editing ? (
                <>
                  <View style={styles.detailGrid}>
                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>WORK EMAIL</Text>
                      <Text style={styles.detailValue}>{session.email}</Text>
                    </View>
                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>MOBILE</Text>
                      <Text style={styles.detailValue}>{session.phone}</Text>
                    </View>
                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>OPERATING ZONE</Text>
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
                    label="Edit Personal Information"
                    variant="primary"
                    size="lg"
                    onPress={() => {
                      setName(session.name);
                      setPhone(session.phone);
                      setZone(session.zone);
                      setPhotoUrl(session.photoUrl ?? '');
                      setProfileFeedback(null);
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
                    label="Work Email (Locked)"
                    value={session.email}
                    onChangeText={() => {}}
                    editable={false}
                  />
                  <AppInput
                    label="Mobile Number"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                  <AppInput
                    label="Assigned City / Zone"
                    value={zone}
                    onChangeText={setZone}
                    autoCapitalize="words"
                  />
                  <AppInput
                    label="Profile Photo URL (Optional)"
                    value={photoUrl}
                    onChangeText={setPhotoUrl}
                    placeholder="https://..."
                  />
                  <Text style={styles.noteText}>
                    {authService.apiConfigured
                      ? 'Changes sync with /api/auth/profile.'
                      : 'Direct media file upload requires a backend storage endpoint; avatar URL and details persist in session.'}
                  </Text>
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
                      loading={savingProfile}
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
              <View style={styles.toggleCard}>
                <View style={styles.flex1}>
                  <Text style={styles.cardRowTitle}>OTP Two-Step Verification</Text>
                  <Text style={styles.cardRowSub}>
                    Require OTP verification on admin sign-in and password reset
                  </Text>
                </View>
                <Switch
                  value={twoFactorEnabled}
                  onValueChange={(v) => void handleToggleTwoFactor(v)}
                  trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                  thumbColor={COLORS.inkDark}
                />
              </View>

              <Text style={styles.sectionTitle}>Change Password</Text>
              {securityFeedback ? (
                <View
                  style={[
                    styles.banner,
                    securityFeedback.tone === 'success'
                      ? styles.bannerSuccess
                      : styles.bannerError,
                  ]}
                >
                  <Text
                    style={
                      securityFeedback.tone === 'success'
                        ? styles.bannerTextOk
                        : styles.bannerTextErr
                    }
                  >
                    {securityFeedback.message}
                  </Text>
                </View>
              ) : null}
              <AppInput
                label="Current Password"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                isPassword
                placeholder="Enter current password"
              />
              <AppInput
                label="New Password"
                value={newPassword}
                onChangeText={setNewPassword}
                isPassword
                placeholder="Enter strong password"
              />
              <PasswordRules strength={passwordStrength} />
              <AppInput
                label="Confirm New Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                isPassword
                placeholder="Re-enter new password"
              />
              <AppButton
                label="Update Password"
                variant="dark"
                size="lg"
                loading={changingPassword}
                onPress={handleChangePassword}
              />

              <Text style={styles.sectionTitle}>Authorized Login History</Text>
              {(session.loginHistory ?? []).map((entry) => (
                <View key={entry.id} style={styles.historyCard}>
                  <View style={styles.historyTop}>
                    <Text style={styles.cardRowTitle}>{entry.device}</Text>
                    <StatusBadge
                      label={entry.status}
                      tone={entry.status === 'Success' ? 'green' : 'red'}
                    />
                  </View>
                  <Text style={styles.cardRowSub}>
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
                  { key: 'rideAlerts', label: 'Live Ride & Dispatch Updates' },
                  { key: 'passAlerts', label: 'Pass Expiry & Usage Alerts' },
                  { key: 'substituteEvents', label: 'Substitute Driver Events' },
                  { key: 'sosEscalations', label: 'Safety & SOS Critical Alerts' },
                ] as const
              ).map((item) => (
                <View key={item.key} style={styles.toggleCard}>
                  <Text style={styles.cardRowTitle}>{item.label}</Text>
                  <Switch
                    value={notifPrefs[item.key]}
                    onValueChange={() => void handleTogglePref(item.key)}
                    trackColor={{ false: '#D1D5DB', true: COLORS.brandYellow }}
                    thumbColor={COLORS.inkDark}
                  />
                </View>
              ))}

              <Text style={styles.sectionTitle}>Default Landing Tab</Text>
              <FilterChips
                options={['Overview', 'Rides', 'Passes'] as const}
                selected={defaultLanding}
                onSelect={setDefaultLanding}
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
        <Text style={styles.sheetTitle}>Sign Out of Admin Portal?</Text>
        <Text style={styles.sheetDesc}>
          {session.name} ({session.email}) will be signed out and returned to the login screen.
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
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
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
  noteText: { fontSize: 11, color: COLORS.textSubtle, lineHeight: 16 },
  banner: { padding: 10, borderRadius: 10, borderWidth: 1 },
  bannerSuccess: { backgroundColor: COLORS.greenBg, borderColor: COLORS.greenBorder },
  bannerError: { backgroundColor: COLORS.redBg, borderColor: COLORS.redBorder },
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
  cardRowTitle: { fontSize: 13, fontWeight: '600', color: COLORS.inkDark, flexShrink: 1 },
  cardRowSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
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
