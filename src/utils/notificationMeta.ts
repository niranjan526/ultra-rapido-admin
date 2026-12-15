import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/tokens';
import type { BadgeTone } from '../components/ui/StatusBadge';
import type { NotificationCategory } from '../types/notification';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export interface NotificationCategoryMeta {
  label: string;
  icon: IoniconName;
  bg: string;
  color: string;
  badgeTone: BadgeTone;
}

export const NOTIFICATION_CATEGORY_META: Record<NotificationCategory, NotificationCategoryMeta> = {
  customer_registration: {
    label: 'Customer Registration',
    icon: 'people-outline',
    bg: COLORS.blueBg,
    color: COLORS.blueDark,
    badgeTone: 'blue',
  },
  rider_registration: {
    label: 'Rider Registration',
    icon: 'person-add-outline',
    bg: COLORS.purpleBg,
    color: COLORS.purpleText,
    badgeTone: 'blue',
  },
  rider_verification: {
    label: 'Rider Verification',
    icon: 'shield-checkmark-outline',
    bg: COLORS.greenBg,
    color: COLORS.greenDark,
    badgeTone: 'green',
  },
  ride_booking: {
    label: 'New Ride Booking',
    icon: 'car-outline',
    bg: COLORS.amberBg,
    color: COLORS.amberText,
    badgeTone: 'yellow',
  },
  ride_cancellation: {
    label: 'Ride Cancellation',
    icon: 'close-circle-outline',
    bg: COLORS.redBg,
    color: COLORS.red,
    badgeTone: 'red',
  },
  ride_completion: {
    label: 'Ride Completion',
    icon: 'checkmark-circle-outline',
    bg: COLORS.greenBg,
    color: COLORS.greenDark,
    badgeTone: 'green',
  },
  rider_reassignment: {
    label: 'Rider Reassignment',
    icon: 'swap-horizontal-outline',
    bg: COLORS.blueBg,
    color: COLORS.blueDark,
    badgeTone: 'blue',
  },
  route_pass: {
    label: 'Route Pass',
    icon: 'git-branch-outline',
    bg: COLORS.blueBg,
    color: COLORS.blueDark,
    badgeTone: 'blue',
  },
  distance_pass: {
    label: 'Distance Pass',
    icon: 'location-outline',
    bg: COLORS.amberBg,
    color: COLORS.amberText,
    badgeTone: 'yellow',
  },
  payment_update: {
    label: 'Payment & Payout',
    icon: 'card-outline',
    bg: COLORS.greenBg,
    color: COLORS.greenDark,
    badgeTone: 'green',
  },
  system_alert: {
    label: 'System Alert',
    icon: 'warning-outline',
    bg: COLORS.redBg,
    color: COLORS.red,
    badgeTone: 'red',
  },
};
