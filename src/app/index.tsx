import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/ui/AppButton';
import { AppCard } from '../components/ui/AppCard';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/tokens';

const LOGO = require('../../assets/ultra-logo.png');

export default function IndexScreen() {
  const { session, isHydrated, logout } = useAuth();

  if (!isHydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.brandYellow} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <AppCard style={styles.card}>
        <Image source={LOGO} style={styles.logo} resizeMode="cover" />
        <View style={styles.badge}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.greenDark} />
          <Text style={styles.badgeText}>Authenticated Session Active</Text>
        </View>
        <Text style={styles.title}>Welcome, {session.name}</Text>
        <Text style={styles.subtitle}>
          Signed in as {session.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin (City Ops)'} ({session.zone})
        </Text>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>Email: {session.email}</Text>
          <Text style={styles.infoText}>Mobile: {session.phone}</Text>
          <Text style={styles.infoText}>Portal Module: Auth Branch Verified</Text>
        </View>
        <AppButton
          label="Sign Out"
          variant="danger"
          size="lg"
          onPress={() => void logout()}
          icon={<Ionicons name="log-out-outline" size={16} color={COLORS.red} />}
        />
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.ink,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: COLORS.greenBg,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.greenDark,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.inkDark,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  infoBox: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.inkDark,
    fontWeight: '500',
  },
});
