import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  CreditCard,
  MapPin,
  RefreshCw,
  Route,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationCategory } from '../types/notification';

export interface NotificationCategoryMeta {
  label: string;
  icon: LucideIcon;
  bg: string;
  color: string;
  badgeClass: string;
}

export const NOTIFICATION_CATEGORY_META: Record<NotificationCategory, NotificationCategoryMeta> = {
  customer_registration: {
    label: 'Customer Registration',
    icon: Users,
    bg: '#dbeafe',
    color: '#1e40af',
    badgeClass: 'badge-blue',
  },
  rider_registration: {
    label: 'Rider Registration',
    icon: UserPlus,
    bg: '#f3e8ff',
    color: '#6b21a8',
    badgeClass: 'badge-blue',
  },
  rider_verification: {
    label: 'Rider Verification',
    icon: ShieldCheck,
    bg: '#dcfce7',
    color: '#166534',
    badgeClass: 'badge-green',
  },
  ride_booking: {
    label: 'New Ride Booking',
    icon: CarFront,
    bg: '#fef3c7',
    color: '#b45309',
    badgeClass: 'badge-yellow',
  },
  ride_cancellation: {
    label: 'Ride Cancellation',
    icon: XCircle,
    bg: '#fee2e2',
    color: '#dc2626',
    badgeClass: 'badge-red',
  },
  ride_completion: {
    label: 'Ride Completion',
    icon: CheckCircle2,
    bg: '#dcfce7',
    color: '#166534',
    badgeClass: 'badge-green',
  },
  rider_reassignment: {
    label: 'Rider Reassignment',
    icon: RefreshCw,
    bg: '#dbeafe',
    color: '#1e40af',
    badgeClass: 'badge-blue',
  },
  route_pass: {
    label: 'Route Pass',
    icon: Route,
    bg: '#dbeafe',
    color: '#1e40af',
    badgeClass: 'badge-blue',
  },
  distance_pass: {
    label: 'Distance Pass',
    icon: MapPin,
    bg: '#fef3c7',
    color: '#b45309',
    badgeClass: 'badge-yellow',
  },
  payment_update: {
    label: 'Payment & Payout',
    icon: CreditCard,
    bg: '#dcfce7',
    color: '#166534',
    badgeClass: 'badge-green',
  },
  system_alert: {
    label: 'System Alert',
    icon: AlertTriangle,
    bg: '#fee2e2',
    color: '#dc2626',
    badgeClass: 'badge-red',
  },
};
