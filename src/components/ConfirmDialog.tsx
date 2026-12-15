import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useNotifications } from '../context/NotificationContext';
import { COLORS } from '../theme/tokens';
import { AppButton } from './ui/AppButton';
import { InFrameModal } from './ui/InFrameModal';

export function ConfirmDialog() {
  const { confirmDialog, closeConfirmDialog } = useNotifications();

  if (!confirmDialog) return null;
  const isDanger = confirmDialog.tone === 'danger';

  return (
    <InFrameModal
      visible={Boolean(confirmDialog)}
      onClose={closeConfirmDialog}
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
        <Text style={styles.title}>{confirmDialog.title}</Text>
      </View>

      <Text style={styles.message}>{confirmDialog.message}</Text>

      <View style={styles.actions}>
        <AppButton
          label={confirmDialog.cancelLabel ?? 'Cancel'}
          variant="outline"
          size="sm"
          onPress={closeConfirmDialog}
          style={styles.flex1}
        />
        <AppButton
          label={confirmDialog.confirmLabel ?? 'Confirm'}
          variant={isDanger ? 'danger' : 'primary'}
          size="sm"
          onPress={() => {
            confirmDialog.onConfirm();
            closeConfirmDialog();
          }}
          style={styles.flex1}
        />
      </View>
    </InFrameModal>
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
