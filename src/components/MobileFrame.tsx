import React from 'react';
import { useSegments } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, MOBILE_FRAME } from '../theme/tokens';

export function MobileFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const segments = useSegments();
  const isAuthRoute = segments[0] === '(auth)';
  const isDesktopWeb = Platform.OS === 'web' && width >= 460;

  if (isDesktopWeb) {
    return (
      <ScrollView
        style={styles.desktopStageScroll}
        contentContainerStyle={[
          styles.desktopStageContent,
          { minHeight: Math.max(height, MOBILE_FRAME.height + 32) },
        ]}
      >
        <View style={styles.desktopFrame} testID="mobile-frame">
          <View style={styles.frameScreen}>{children}</View>
        </View>
      </ScrollView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.nativeSafeArea,
        { backgroundColor: isAuthRoute ? COLORS.ink : COLORS.surface },
      ]}
      edges={['top', 'bottom']}
    >
      <View
        style={[
          styles.nativeFrame,
          { backgroundColor: isAuthRoute ? COLORS.ink : COLORS.surface },
        ]}
        testID="mobile-frame"
      >
        <View style={styles.frameScreen}>{children}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  desktopStageScroll: {
    flex: 1,
    backgroundColor: COLORS.ink,
  },
  desktopStageContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  desktopFrame: {
    width: MOBILE_FRAME.width,
    height: MOBILE_FRAME.height,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.45,
    shadowRadius: 32,
    elevation: 16,
    position: 'relative',
  },
  nativeSafeArea: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  nativeFrame: {
    flex: 1,
    width: '100%',
    maxWidth: MOBILE_FRAME.width,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  frameScreen: {
    flex: 1,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
});
