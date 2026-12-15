import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileFrame } from '../components/MobileFrame';
import { AuthProvider } from '../context/AuthContext';
import { COLORS } from '../theme/tokens';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <MobileFrame>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { flex: 1, backgroundColor: COLORS.surface },
            }}
          />
        </MobileFrame>
        <StatusBar style="dark" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
