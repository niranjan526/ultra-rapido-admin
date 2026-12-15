import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AuthRequiredGate } from '../components/AuthRequiredGate';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/tokens';

export default function IndexScreen() {
  const { session, isHydrated } = useAuth();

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

  if (session.accountRole === 'CUSTOMER') {
    return <AuthRequiredGate isCustomerBlocked />;
  }

  return <Redirect href="/dashboard" />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
});
