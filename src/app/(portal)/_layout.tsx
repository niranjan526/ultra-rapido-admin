import { Slot } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AuthRequiredGate } from '../../components/AuthRequiredGate';
import { PortalLayout } from '../../components/PortalLayout';
import { AdminProvider } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import { NotificationProvider } from '../../context/NotificationContext';
import { COLORS } from '../../theme/tokens';

export default function PortalGroupLayout() {
  const { session, isHydrated } = useAuth();

  if (!isHydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.brandYellow} />
      </View>
    );
  }

  if (!session) {
    return <AuthRequiredGate />;
  }

  if (session.accountRole === 'CUSTOMER') {
    return <AuthRequiredGate isCustomerBlocked />;
  }

  return (
    <NotificationProvider>
      <AdminProvider>
        <PortalLayout>
          <Slot />
        </PortalLayout>
      </AdminProvider>
    </NotificationProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
});
