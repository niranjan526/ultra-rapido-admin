import type { PortalRole, PortalSession } from './auth';

export type { PortalRole, PortalSession };

export type VehicleCategory =
  | 'Bike'
  | 'Bike Lite'
  | 'Auto'
  | 'Car'
  | 'Maxi Cab'
  | 'Travels Van';

export type FuelType = 'Petrol' | 'Diesel' | 'Electric';

export interface KycDocuments {
  aadhaar: boolean;
  drivingLicense: boolean;
  profilePhoto: boolean;
  selfieWithId: boolean;
  rcValid: boolean;
  insuranceValid: boolean;
}

export type CaptainAccountStatus = 'Pending' | 'Approved' | 'Rejected' | 'Suspended';
export type CaptainNonSuspendedStatus = 'Pending' | 'Approved' | 'Rejected';

export interface CaptainSuspensionEntry {
  id: string;
  action: 'Suspended' | 'Suspension Removed';
  previousStatus: CaptainNonSuspendedStatus;
  resultingStatus: CaptainAccountStatus;
  actorName: string;
  actorRole: PortalRole;
  timestamp: string;
}

export interface CaptainRecord {
  id: string;
  name: string;
  phone: string;
  vehicleType: VehicleCategory;
  vehicleNumber: string;
  model: string;
  rating: number;
  onlineStatus: 'Online' | 'Offline' | 'On Trip';
  kycStatus: CaptainAccountStatus;
  previousKycStatus?: CaptainNonSuspendedStatus;
  suspendedAt?: string;
  suspendedBy?: string;
  suspensionHistory?: CaptainSuspensionEntry[];
  driverPassActive: boolean;
  todayEarnings: number;
  walletBalance: number;
  zone: string;
  documents: KycDocuments;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  walletBalance: number;
  activePass: string | null;
  totalRides: number;
  zone: string;
  status: 'Active' | 'Flagged';
}

export interface RideRecord {
  id: string;
  customerName: string;
  captainName: string | null;
  pickup: string;
  drop: string;
  vehicleType: VehicleCategory;
  fare: number;
  pin: string;
  paymentMode: 'UPI' | 'Ultra Pass' | 'Ultra Wallet' | 'Cash';
  status: 'Searching' | 'Captain Assigned' | 'On Trip' | 'Completed' | 'Cancelled';
  passApplied: boolean;
  createdAt: string;
  zone: string;
}

export interface SafetyTicket {
  id: string;
  severity: 'SOS Critical' | 'High' | 'Medium';
  category: string;
  reporterName: string;
  reporterRole: 'Customer' | 'Captain';
  rideId: string;
  description: string;
  status: 'Open' | 'Investigating' | 'Resolved';
  createdAt: string;
}

export interface PassPlanConfig {
  id: string;
  duration: 'Daily' | 'Weekly' | 'Monthly';
  passType: 'Route Pass' | 'Distance Pass';
  ridePreference: 'Self Ride' | 'Shared Ride';
  vehicleType: VehicleCategory;
  price: number;
  kmLimit: number | null;
  ridesLimit: number;
  maxPassengers: number;
  fuelTypes: FuelType[];
  active: boolean;
}

export interface PurchasedRoutePass {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  planName: string;
  vehicleType: VehicleCategory;
  routeCorridor: string;
  totalRides: number;
  usedRides: number;
  scheduledRides: number;
  validFrom: string;
  validUntil: string;
  status: 'Active' | 'Expired';
  price: number;
}

export interface PurchasedDistancePass {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  planName: string;
  vehicleType: VehicleCategory;
  totalKm: number;
  usedKm: number;
  remainingKm: number;
  validFrom: string;
  validUntil: string;
  status: 'Active' | 'Exhausted' | 'Expired';
  price: number;
}

export interface PassUsageRecord {
  id: string;
  passId: string;
  passType: 'Route Pass' | 'Distance Pass';
  customerName: string;
  rideId: string;
  routeSummary: string;
  kmUsed: number | null;
  timestamp: string;
}

export interface RateCardConfig {
  vehicleType: VehicleCategory;
  baseFare: number;
  perKmRate: number;
  surgeMultiplier: number;
  passDiscountPct: number;
}

export interface PromoCode {
  id: string;
  code: string;
  discountAmount: number;
  minFare: number;
  active: boolean;
  usesCount: number;
}

export interface PayoutRequest {
  id: string;
  captainName: string;
  upiId: string;
  amount: number;
  tripsCount: number;
  status: 'Pending' | 'Processed' | 'Held';
  requestedAt: string;
}

export interface PaymentTransaction {
  id: string;
  kind:
    | 'Customer Ride Payment'
    | 'Route Pass Purchase'
    | 'Distance Pass Purchase'
    | 'Wallet Credit'
    | 'Captain Payout'
    | 'Refund';
  partyName: string;
  referenceId: string;
  amount: number;
  mode: 'UPI' | 'Ultra Pass' | 'Ultra Wallet' | 'Cash';
  status: 'Completed' | 'Pending' | 'Refunded' | 'Held';
  refundReason?: string;
  timestamp: string;
}

export type AdminSubRole =
  | 'SUPER_ADMIN'
  | 'OPERATIONS_ADMIN'
  | 'FINANCE_ADMIN'
  | 'SUPPORT_AGENT';

export interface RoleDefinition {
  id: string;
  roleKey: AdminSubRole;
  displayName: string;
  description: string;
  modules: string[];
  editable: boolean;
}

export interface CityConfig {
  id: string;
  name: string;
  state: string;
  zones: string[];
  active: boolean;
  serviceAvailable: boolean;
  passEnabled: boolean;
  assignedAdminEmails: string[];
  activeRidesCount: number;
}

export interface CommissionRule {
  id: string;
  scope: 'Global' | 'City' | 'Ride Type';
  target: string;
  commissionPct: number;
  passFixedPayoutPerRide: number;
  passFixedPayoutPerKm: number;
  updatedAt: string;
  updatedBy: string;
}

export interface SecurityEvent {
  id: string;
  actorEmail: string;
  eventType: 'Login Success' | 'Failed Login' | 'Role Change' | 'Permission Change' | 'Sensitive Action';
  ipOrDevice: string;
  detail: string;
  timestamp: string;
}

export interface ServiceHealthItem {
  id: string;
  service: string;
  status: 'Operational' | 'Degraded' | 'Unconfigured';
  latencyMs: number | null;
  detail: string;
  lastChecked: string;
}

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: PortalRole;
  subRole?: AdminSubRole;
  zone: string;
  permissions: string[];
  restrictedModules?: string[];
  status: 'Active' | 'Suspended';
  lastActive: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: PortalRole;
  action: string;
  target: string;
  timestamp: string;
}

export interface PlatformFeatureFlags {
  distancePassEnabled: boolean;
  sharedRidePassEnabled: boolean;
  instantUpiPayouts: boolean;
  helmetMandatoryCheck: boolean;
  sosAutoEscalation: boolean;
  maintenanceMode: boolean;
}

export interface GlobalPolicySettings {
  baseSurgeCap: number;
  passRefundPolicy: 'Pro-Rata Only' | 'Full within 24h' | 'Admin Discretion';
  cancellationFeeRs: number;
  freeCancelWindowMins: number;
  passExpiryReminderDays: number;
}
