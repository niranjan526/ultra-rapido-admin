import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/ui/AppButton';
import { AppCard } from '../components/ui/AppCard';
import { InFrameModal } from '../components/ui/InFrameModal';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/tokens';

const LOGO = require('../../assets/ultra-logo.png');

export default function IndexScreen() {
  const { session, isHydrated, logout } = useAuth();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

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
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppCard style={styles.card}>
          <View style={styles.brand}>
            <Image source={LOGO} style={styles.logo} resizeMode="cover" />
            <Text style={styles.brandName}>Ultra Rapido</Text>
            <Text style={styles.brandSub}>Protected Session Verified</Text>
          </View>

          <View style={styles.verifiedBanner}>
            <Ionicons name="shield-checkmark" size={18} color={COLORS.greenDark} />
            <Text style={styles.verifiedText}>
              Authenticated session active — protected route access granted.
            </Text>
          </View>

          <View style={styles.details}>
            <Text style={styles.detailLine}>
              <Text style={styles.detailLabel}>Name: </Text>
              {session.name}
            </Text>
            <Text style={styles.detailLine}>
              <Text style={styles.detailLabel}>Email: </Text>
              {session.email}
            </Text>
            <Text style={styles.detailLine}>
              <Text style={styles.detailLabel}>Mobile: </Text>
              {session.phone}
            </Text>
            <Text style={styles.detailLine}>
              <Text style={styles.detailLabel}>Role: </Text>
              {session.role} ({session.zone})
            </Text>
          </View>

          <AppButton
            label="Sign Out"
            variant="dark"
            size="lg"
            onPress={() => setConfirmSignOut(true)}
            icon={<Ionicons name="log-out-outline" size={16} color={COLORS.white} />}
          />
        </AppCard>
      </ScrollView>

      <InFrameModal
        visible={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        variant="bottom-sheet"
      >
        <Text style={styles.sheetTitle}>Sign Out of Portal?</Text>
        <Text style={styles.sheetDesc}>
          {session.name} ({session.email}) will be signed out of this session.
        </Text>
        <AppButton
          label="Confirm Sign Out"
          variant="danger"
          size="lg"
          onPress={async () => {
            setConfirmSignOut(false);
            await logout();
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
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  container: {
    flex: 1,
    position: 'relative',
  },
  scrollContent: {
    padding: 16,
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    padding: 20,
    borderRadius: 18,
  },
  brand: {
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
    marginBottom: 4,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  brandSub: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  verifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.greenBg,
  },
  verifiedText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.greenDark,
  },
  details: {
    gap: 6,
    paddingVertical: 6,
  },
  detailLine: {
    fontSize: 13,
    color: COLORS.inkDark,
  },
  detailLabel: {
    fontWeight: '700',
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  sheetDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
});
