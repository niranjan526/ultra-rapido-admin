import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/tokens';
import { AppButton } from './ui/AppButton';
import { AppCard } from './ui/AppCard';

const LOGO = require('../../assets/ultra-logo.png');

export function AuthRequiredGate({ isCustomerBlocked = false }: { isCustomerBlocked?: boolean }) {
  const { session, logout } = useAuth();
  const router = useRouter();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <AppCard style={styles.card}>
        <Image source={LOGO} style={styles.logo} resizeMode="cover" />
        <View
          style={[
            styles.iconBox,
            { backgroundColor: isCustomerBlocked ? COLORS.redBg : COLORS.warmTint },
          ]}
        >
          <Ionicons
            name={isCustomerBlocked ? 'shield-outline' : 'lock-closed-outline'}
            size={24}
            color={isCustomerBlocked ? COLORS.red : COLORS.brandGoldDark}
          />
        </View>
        <Text style={styles.title}>
          {isCustomerBlocked ? 'Admin Portal Access Restricted' : 'Authentication Required'}
        </Text>
        <Text style={styles.desc}>
          {isCustomerBlocked
            ? `Signed in as ${session?.name ?? ''} (${session?.email ?? ''}) with a Customer account. Admin Operations routes require an authorized staff account.`
            : 'Protected dashboard routes require an active authenticated staff session. Sign in via the Authentication module to continue.'}
        </Text>
        {isCustomerBlocked ? (
          <AppButton
            label="Sign Out & Switch Account"
            variant="dark"
            size="lg"
            onPress={async () => {
              await logout();
              router.replace('/login' as never);
            }}
            icon={<Ionicons name="log-out-outline" size={16} color={COLORS.white} />}
          />
        ) : (
          <AppButton
            label="Go to Sign In"
            variant="primary"
            size="lg"
            onPress={() => router.replace('/login' as never)}
            icon={<Ionicons name="log-in-outline" size={16} color={COLORS.inkDark} />}
          />
        )}
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  card: {
    alignItems: 'center',
    padding: 22,
    gap: 12,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.inkDark,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
