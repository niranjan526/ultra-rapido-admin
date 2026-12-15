import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useNotifications } from '../context/NotificationContext';
import { COLORS } from '../theme/tokens';
import type { ConfirmDialogConfig } from '../types/notification';
import { AppButton } from './ui/AppButton';
import { InFrameModal } from './ui/InFrameModal';

function ConfirmDialogContent({
  config,
  onClose,
}: {
  config: ConfirmDialogConfig;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const isDanger = config.tone === 'danger';

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await config.onConfirm();
    } finally {
      setSubmitting(false);
      onClose();
    }
  };

  return (
    <InFrameModal
      visible
      onClose={handleClose}
      variant="center"
      testID="confirm-dialog-backdrop"
    >
      <View style={styles.header}>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: isDanger ? COLORS.redBg : COLORS.amberBg },
          ]}
        >
          <Ionicons
            name="warning-outline"
            size={20}
            color={isDanger ? COLORS.red : COLORS.amberText}
          />
        </View>
        <Text style={styles.title}>{config.title}</Text>
      </View>

      <Text style={styles.message}>{config.message}</Text>

      <View style={styles.actions}>
        <AppButton
          label={config.cancelLabel ?? 'Cancel'}
          variant="outline"
          size="sm"
          disabled={submitting}
          onPress={handleClose}
          style={styles.flex1}
        />
        <AppButton
          label={config.confirmLabel ?? 'Confirm'}
          variant={isDanger ? 'danger' : 'primary'}
          size="sm"
          loading={submitting}
          disabled={submitting}
          onPress={handleConfirm}
          style={styles.flex1}
        />
      </View>
    </InFrameModal>
  );
}

export function ConfirmDialog() {
  const { confirmDialog, closeConfirmDialog } = useNotifications();

  if (!confirmDialog) return null;
  return (
    <ConfirmDialogContent
      key={`${confirmDialog.title}-${confirmDialog.message}`}
      config={confirmDialog}
      onClose={closeConfirmDialog}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  message: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  flex1: {
    flex: 1,
  },
});
