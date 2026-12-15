import { Ionicons } from '@expo/vector-icons';
import { type Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNotifications } from '../context/NotificationContext';
import { COLORS } from '../theme/tokens';
import { NOTIFICATION_CATEGORY_META } from '../utils/notificationMeta';

export function NotificationToasts() {
  const { toasts, dismissToast, markAsRead } = useNotifications();
  const router = useRouter();

  if (toasts.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="box-none" testID="toast-container">
      {toasts.map((toast) => {
        const meta = NOTIFICATION_CATEGORY_META[toast.category];
        const borderLeftColor =
          toast.severity === 'critical'
            ? COLORS.red
            : toast.severity === 'success'
            ? COLORS.green
            : toast.severity === 'warning'
            ? '#D97706'
            : COLORS.brandYellow;

        return (
          <View
            key={toast.id}
            style={[styles.card, { borderLeftColor }]}
            testID="toast-card"
          >
            <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
              <Ionicons name={meta.icon} size={16} color={meta.color} />
            </View>
            <Pressable
              style={styles.body}
              onPress={() => {
                markAsRead(toast.id);
                dismissToast(toast.id);
                router.push(toast.targetRoute as Href);
              }}
            >
              <Text style={styles.title}>{toast.title}</Text>
              <Text style={styles.message}>{toast.message}</Text>
              <Text style={styles.link}>Open {meta.label} →</Text>
            </Pressable>
            <Pressable
              onPress={() => dismissToast(toast.id)}
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={16} color={COLORS.textSubtle} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 62,
    left: 12,
    right: 12,
    zIndex: 70,
    gap: 8,
  },
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 10,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  message: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  link: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.brandGoldDark,
    marginTop: 2,
  },
  closeBtn: {
    padding: 2,
  },
});
