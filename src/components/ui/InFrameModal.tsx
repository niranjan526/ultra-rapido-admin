import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { COLORS } from '../../theme/tokens';

interface InFrameModalProps {
  visible: boolean;
  onClose: () => void;
  variant?: 'center' | 'bottom-sheet';
  children: React.ReactNode;
  testID?: string;
}

export function InFrameModal({
  visible,
  onClose,
  variant = 'center',
  children,
  testID,
}: InFrameModalProps) {
  if (!visible) return null;

  return (
    <View
      style={[
        styles.backdrop,
        variant === 'bottom-sheet' ? styles.backdropBottom : styles.backdropCenter,
      ]}
      testID={testID ?? 'in-frame-modal-backdrop'}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close overlay"
      />
      <View
        style={[
          styles.card,
          variant === 'bottom-sheet' ? styles.bottomSheet : styles.centerCard,
        ]}
      >
        {variant === 'bottom-sheet' ? <View style={styles.handle} /> : null}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.52)',
    zIndex: 80,
  },
  backdropCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  backdropBottom: {
    justifyContent: 'flex-end',
    padding: 0,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 18,
  },
  centerCard: {
    borderRadius: 16,
    maxHeight: '85%',
    padding: 16,
  },
  bottomSheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomWidth: 0,
    maxHeight: '82%',
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 12,
  },
  scrollContent: {
    gap: 12,
  },
});
