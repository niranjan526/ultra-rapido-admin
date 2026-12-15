import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';
import { AppButton } from './ui/AppButton';
import { AppCard } from './ui/AppCard';

const LOGO = require('../../assets/ultra-logo.png');

export function AuthRequiredGate() {
  const router = useRouter();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <AppCard style={styles.card}>
        <Image source={LOGO} style={styles.logo} resizeMode="cover" />
        <View style={styles.iconBox}>
          <Ionicons name="lock-closed-outline" size={24} color={COLORS.brandGoldDark} />
        </View>
        <Text style={styles.title}>Authentication Required</Text>
        <Text style={styles.desc}>
          Protected dashboard routes require an active authenticated administrator session. Sign in
          to continue.
        </Text>
        <AppButton
          label="Go to Sign In"
          variant="primary"
          size="lg"
          onPress={() => router.replace('/login')}
          icon={<Ionicons name="log-in-outline" size={16} color={COLORS.inkDark} />}
        />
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
    backgroundColor: COLORS.warmTint,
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
