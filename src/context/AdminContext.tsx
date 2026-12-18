import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  canAdminManageCaptainSuspension,
  dashboardApiService,
  INITIAL_CAPTAINS,
  type CaptainActionResult,
} from '../services/dashboardApiService';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';
import type {
  AdminSubRole,
  AdminUserAccount,
  AuditLogEntry,
  CaptainNonSuspendedStatus,
  CaptainRecord,
  CityConfig,
  CommissionRule,
  CustomerRecord,
  GlobalPolicySettings,
  PassPlanConfig,
  PassUsageRecord,
  PaymentTransaction,
  PayoutRequest,
  PlatformFeatureFlags,
  PortalRole,
  PortalSession,
  PromoCode,
  PurchasedDistancePass,
  PurchasedRoutePass,
  RateCardConfig,
  RideRecord,
  RoleDefinition,
  SafetyTicket,
  SecurityEvent,
  ServiceHealthItem,
  VehicleCategory,
} from '../types/admin';
import type { NotifyInput } from '../types/notification';

interface AdminContextValue {
  session: PortalSession | null;
  switchRole: (role: PortalRole) => Promise<void>;
  logout: () => Promise<void>;

  captains: CaptainRecord[];
  captainActionLoadingIds: Record<string, boolean>;
  canManageCaptainSuspension: boolean;
  refreshCaptains: () => Promise<void>;
  updateCaptainKyc: (
    captainId: string,
    status: CaptainNonSuspendedStatus
  ) => Promise<CaptainActionResult>;
  suspendCaptain: (captainId: string) => Promise<CaptainActionResult>;
  unsuspendCaptain: (captainId: string) => Promise<CaptainActionResult>;

  customers: CustomerRecord[];
  creditCustomerWallet: (customerId: string, amount: number) => void;
  toggleCustomerFlag: (customerId: string) => void;

  rides: RideRecord[];
  assignCaptainToRide: (rideId: string, captainName: string, isReassignment?: boolean) => void;
  updateRideStatus: (rideId: string, status: RideRecord['status']) => void;

  safetyTickets: SafetyTicket[];
  updateSafetyTicketStatus: (ticketId: string, status: SafetyTicket['status']) => void;

  passPlans: PassPlanConfig[];
  updatePassPlan: (
    planId: string,
    patch: Partial<Pick<PassPlanConfig, 'price' | 'kmLimit' | 'ridesLimit' | 'active'>>
  ) => void;

  routePasses: PurchasedRoutePass[];
  distancePasses: PurchasedDistancePass[];
  passUsageHistory: PassUsageRecord[];

  rateCards: RateCardConfig[];
  updateRateCard: (
    vehicleType: VehicleCategory,
    patch: Partial<Omit<RateCardConfig, 'vehicleType'>>
  ) => void;

  promos: PromoCode[];
  togglePromo: (promoId: string) => void;
  addPromo: (code: string, discountAmount: number, minFare: number) => void;

  payouts: PayoutRequest[];
  updatePayoutStatus: (payoutId: string, status: PayoutRequest['status']) => void;

  transactions: PaymentTransaction[];

  adminUsers: AdminUserAccount[];
  createAdminUser: (user: {
    name: string;
    email: string;
    role: PortalRole;
    subRole?: AdminSubRole;
    zone: string;
    permissions: string[];
    restrictedModules?: string[];
  }) => void;
  updateAdminUser: (
    adminId: string,
    patch: Partial<
      Pick<AdminUserAccount, 'name' | 'zone' | 'role' | 'subRole' | 'permissions' | 'restrictedModules'>
    >
  ) => void;
  toggleAdminUserStatus: (adminId: string) => void;

  roles: RoleDefinition[];
  createRoleDefinition: (role: Omit<RoleDefinition, 'id'>) => void;
  updateRoleModules: (roleId: string, modules: string[]) => void;
  deleteRoleDefinition: (roleId: string) => void;

  cities: CityConfig[];
  addCity: (city: Omit<CityConfig, 'id' | 'activeRidesCount'>) => void;
  updateCity: (cityId: string, patch: Partial<Omit<CityConfig, 'id'>>) => void;

  commissionRules: CommissionRule[];
  updateCommissionRule: (
    ruleId: string,
    patch: Partial<Pick<CommissionRule, 'commissionPct' | 'passFixedPayoutPerRide' | 'passFixedPayoutPerKm'>>
  ) => void;
  addCommissionRule: (rule: Omit<CommissionRule, 'id' | 'updatedAt' | 'updatedBy'>) => void;

  securityEvents: SecurityEvent[];
  serviceHealth: ServiceHealthItem[];
  refreshServiceHealth: () => void;

  globalPolicies: GlobalPolicySettings;
  updateGlobalPolicies: (patch: Partial<GlobalPolicySettings>) => void;

  featureFlags: PlatformFeatureFlags;
  toggleFeatureFlag: (flag: keyof PlatformFeatureFlags) => void;

  auditLogs: AuditLogEntry[];
}

const AdminContext = createContext<AdminContextValue | null>(null);

const INITIAL_CUSTOMERS: CustomerRecord[] = [
  {
    id: 'cust-1',
    name: 'T Prasanth',
    phone: '+91 98765 43210',
    email: 'prasanth.t@ultrarapido.in',
    walletBalance: 245,
    activePass: 'Monthly Pass · Route Pass (Auto)',
    totalRides: 24,
    zone: 'Hyderabad',
    status: 'Active',
  },
  {
    id: 'cust-2',
    name: 'Ananya Rao',
    phone: '+91 99120 77889',
    email: 'ananya.rao@example.com',
    walletBalance: 410,
    activePass: 'Weekly Pass · Distance 50 km (Bike)',
    totalRides: 16,
    zone: 'Visakhapatnam',
    status: 'Active',
  },
  {
    id: 'cust-3',
    name: 'Vikram Nair',
    phone: '+91 90001 22334',
    email: 'vikram.n@example.com',
    walletBalance: 45,
    activePass: null,
    totalRides: 9,
    zone: 'Hyderabad',
    status: 'Flagged',
  },
];

const INITIAL_RIDES: RideRecord[] = [
  {
    id: 'UR-9041',
    customerName: 'T Prasanth',
    captainName: 'G Lalith Sarwan',
    pickup: '13-16-22/1, Desella St, Gachibowli',
    drop: 'HITEC City, Cyber Towers',
    vehicleType: 'Auto',
    fare: 150,
    pin: '3628',
    paymentMode: 'Ultra Pass',
    status: 'On Trip',
    passApplied: true,
    createdAt: '2 mins ago',
    zone: 'Hyderabad',
  },
  {
    id: 'UR-9042',
    customerName: 'Ananya Rao',
    captainName: null,
    pickup: 'Dwaraka Nagar Bus Complex',
    drop: 'MVP Colony Sector 4',
    vehicleType: 'Bike',
    fare: 24,
    pin: '4910',
    paymentMode: 'Ultra Wallet',
    status: 'Searching',
    passApplied: false,
    createdAt: 'Just now',
    zone: 'Visakhapatnam',
  },
  {
    id: 'UR-9040',
    customerName: 'Vikram Nair',
    captainName: 'Rahul Sharma',
    pickup: 'RTC Complex',
    drop: 'Gajuwaka',
    vehicleType: 'Bike Lite',
    fare: 85,
    pin: '7742',
    paymentMode: 'UPI',
    status: 'Completed',
    passApplied: false,
    createdAt: '28 mins ago',
    zone: 'Visakhapatnam',
  },
  {
    id: 'UR-9039',
    customerName: 'T Prasanth',
    captainName: 'Suresh Kumar',
    pickup: 'Maddilapalem',
    drop: 'Railway Station',
    vehicleType: 'Maxi Cab',
    fare: 210,
    pin: '1194',
    paymentMode: 'Cash',
    status: 'Cancelled',
    passApplied: false,
    createdAt: '1 hr ago',
    zone: 'Hyderabad',
  },
];

const INITIAL_SAFETY: SafetyTicket[] = [
  {
    id: 'SAF-104',
    severity: 'SOS Critical',
    category: 'SOS Triggered on Active Ride',
    reporterName: 'T Prasanth',
    reporterRole: 'Customer',
    rideId: 'UR-9041',
    description: 'Customer tapped Safety Center SOS alert near Madhapur signal.',
    status: 'Open',
    createdAt: '3 mins ago',
  },
  {
    id: 'SAF-103',
    severity: 'High',
    category: 'Safety / Helmet not provided',
    reporterName: 'Ananya Rao',
    reporterRole: 'Customer',
    rideId: 'UR-9040',
    description: 'Pillion helmet was missing during morning Bike Lite ride.',
    status: 'Investigating',
    createdAt: '42 mins ago',
  },
  {
    id: 'SAF-102',
    severity: 'Medium',
    category: 'Fare mismatch',
    reporterName: 'Vikram Nair',
    reporterRole: 'Customer',
    rideId: 'UR-9039',
    description: 'Promo code FREERIDE discount did not reflect on final receipt.',
    status: 'Resolved',
    createdAt: '3 hrs ago',
  },
];

const INITIAL_PASS_PLANS: PassPlanConfig[] = [
  {
    id: 'plan-1',
    duration: 'Daily',
    passType: 'Route Pass',
    ridePreference: 'Self Ride',
    vehicleType: 'Bike',
    price: 49,
    kmLimit: null,
    ridesLimit: 2,
    maxPassengers: 1,
    fuelTypes: ['Petrol', 'Electric'],
    active: true,
  },
  {
    id: 'plan-2',
    duration: 'Weekly',
    passType: 'Route Pass',
    ridePreference: 'Self Ride',
    vehicleType: 'Auto',
    price: 349,
    kmLimit: null,
    ridesLimit: 14,
    maxPassengers: 1,
    fuelTypes: ['Petrol', 'Electric'],
    active: true,
  },
  {
    id: 'plan-3',
    duration: 'Monthly',
    passType: 'Distance Pass',
    ridePreference: 'Shared Ride',
    vehicleType: 'Car',
    price: 1699,
    kmLimit: 50,
    ridesLimit: 60,
    maxPassengers: 4,
    fuelTypes: ['Petrol', 'Diesel', 'Electric'],
    active: true,
  },
  {
    id: 'plan-4',
    duration: 'Weekly',
    passType: 'Distance Pass',
    ridePreference: 'Shared Ride',
    vehicleType: 'Travels Van',
    price: 899,
    kmLimit: 75,
    ridesLimit: 20,
    maxPassengers: 7,
    fuelTypes: ['Diesel', 'Electric'],
    active: true,
  },
];

const INITIAL_ROUTE_PASSES: PurchasedRoutePass[] = [
  {
    id: 'RP-101',
    customerId: 'cust-1',
    customerName: 'T Prasanth',
    customerPhone: '+91 98765 43210',
    planName: 'Monthly Route Pass · Auto',
    vehicleType: 'Auto',
    routeCorridor: 'Gachibowli ↔ HITEC City',
    totalRides: 30,
    usedRides: 14,
    scheduledRides: 2,
    validFrom: '01 Dec 2026',
    validUntil: '31 Dec 2026',
    status: 'Active',
    price: 1199,
  },
  {
    id: 'RP-094',
    customerId: 'cust-3',
    customerName: 'Vikram Nair',
    customerPhone: '+91 90001 22334',
    planName: 'Weekly Route Pass · Bike',
    vehicleType: 'Bike',
    routeCorridor: 'Madhapur ↔ Jubilee Hills',
    totalRides: 14,
    usedRides: 14,
    scheduledRides: 0,
    validFrom: '20 Nov 2026',
    validUntil: '27 Nov 2026',
    status: 'Expired',
    price: 299,
  },
];

const INITIAL_DISTANCE_PASSES: PurchasedDistancePass[] = [
  {
    id: 'DP-201',
    customerId: 'cust-2',
    customerName: 'Ananya Rao',
    customerPhone: '+91 99120 77889',
    planName: 'Weekly Distance 50 km · Bike',
    vehicleType: 'Bike',
    totalKm: 50,
    usedKm: 28.4,
    remainingKm: 21.6,
    validFrom: '10 Dec 2026',
    validUntil: '17 Dec 2026',
    status: 'Active',
    price: 399,
  },
  {
    id: 'DP-188',
    customerId: 'cust-1',
    customerName: 'T Prasanth',
    customerPhone: '+91 98765 43210',
    planName: 'Monthly Distance 50 km · Car',
    vehicleType: 'Car',
    totalKm: 50,
    usedKm: 50,
    remainingKm: 0,
    validFrom: '01 Nov 2026',
    validUntil: '30 Nov 2026',
    status: 'Exhausted',
    price: 1699,
  },
];

const INITIAL_PASS_USAGE: PassUsageRecord[] = [
  {
    id: 'PU-1',
    passId: 'RP-101',
    passType: 'Route Pass',
    customerName: 'T Prasanth',
    rideId: 'UR-9041',
    routeSummary: 'Gachibowli → HITEC City, Cyber Towers',
    kmUsed: null,
    timestamp: '2 mins ago',
  },
  {
    id: 'PU-2',
    passId: 'DP-201',
    passType: 'Distance Pass',
    customerName: 'Ananya Rao',
    rideId: 'UR-9034',
    routeSummary: 'Dwaraka Nagar → MVP Colony',
    kmUsed: 6.2,
    timestamp: 'Yesterday',
  },
];

const INITIAL_RATE_CARDS: RateCardConfig[] = [
  { vehicleType: 'Bike', baseFare: 15, perKmRate: 6, surgeMultiplier: 1.0, passDiscountPct: 20 },
  { vehicleType: 'Bike Lite', baseFare: 12, perKmRate: 5, surgeMultiplier: 1.0, passDiscountPct: 20 },
  { vehicleType: 'Auto', baseFare: 25, perKmRate: 12, surgeMultiplier: 1.15, passDiscountPct: 25 },
  { vehicleType: 'Car', baseFare: 45, perKmRate: 16, surgeMultiplier: 1.1, passDiscountPct: 20 },
  { vehicleType: 'Maxi Cab', baseFare: 60, perKmRate: 20, surgeMultiplier: 1.2, passDiscountPct: 18 },
  { vehicleType: 'Travels Van', baseFare: 90, perKmRate: 26, surgeMultiplier: 1.0, passDiscountPct: 15 },
];

const INITIAL_PROMOS: PromoCode[] = [
  { id: 'pr-1', code: 'FREERIDE', discountAmount: 20, minFare: 40, active: true, usesCount: 1420 },
  { id: 'pr-2', code: 'YELLOWLINE', discountAmount: 30, minFare: 120, active: true, usesCount: 685 },
];

const INITIAL_PAYOUTS: PayoutRequest[] = [
  {
    id: 'pay-201',
    captainName: 'G Lalith Sarwan',
    upiId: 'lalith.sarwan@okaxis',
    amount: 2480,
    tripsCount: 18,
    status: 'Pending',
    requestedAt: '10 mins ago',
  },
  {
    id: 'pay-202',
    captainName: 'Rahul Sharma',
    upiId: 'rahul.sharma@ybl',
    amount: 1960,
    tripsCount: 14,
    status: 'Pending',
    requestedAt: '35 mins ago',
  },
  {
    id: 'pay-203',
    captainName: 'Suresh Kumar',
    upiId: 'suresh.k@okhdfcbank',
    amount: 1120,
    tripsCount: 7,
    status: 'Processed',
    requestedAt: 'Yesterday',
  },
];

const INITIAL_TRANSACTIONS: PaymentTransaction[] = [
  {
    id: 'TXN-501',
    kind: 'Customer Ride Payment',
    partyName: 'Vikram Nair',
    referenceId: 'UR-9040',
    amount: 85,
    mode: 'UPI',
    status: 'Completed',
    timestamp: '28 mins ago',
  },
  {
    id: 'TXN-500',
    kind: 'Route Pass Purchase',
    partyName: 'T Prasanth',
    referenceId: 'RP-101',
    amount: 1199,
    mode: 'UPI',
    status: 'Completed',
    timestamp: '01 Dec 2026',
  },
  {
    id: 'TXN-499',
    kind: 'Distance Pass Purchase',
    partyName: 'Ananya Rao',
    referenceId: 'DP-201',
    amount: 399,
    mode: 'Ultra Wallet',
    status: 'Completed',
    timestamp: '10 Dec 2026',
  },
  {
    id: 'TXN-498',
    kind: 'Captain Payout',
    partyName: 'Suresh Kumar',
    referenceId: 'pay-203',
    amount: 1120,
    mode: 'UPI',
    status: 'Completed',
    timestamp: 'Yesterday',
  },
  {
    id: 'TXN-497',
    kind: 'Refund',
    partyName: 'Vikram Nair',
    referenceId: 'UR-9039',
    amount: 20,
    mode: 'Ultra Wallet',
    status: 'Refunded',
    refundReason: 'Promo code FREERIDE adjustment (SAF-102)',
    timestamp: '3 hrs ago',
  },
];

const INITIAL_ADMINS: AdminUserAccount[] = [
  {
    id: 'adm-1',
    name: 'Kiran Varma',
    email: 'kiran.admin@ultrarapido.in',
    role: 'ADMIN',
    subRole: 'OPERATIONS_ADMIN',
    zone: 'Hyderabad',
    permissions: ['KYC', 'Rides', 'Safety', 'Support'],
    restrictedModules: ['Finance', 'RBAC', 'Cities'],
    status: 'Active',
    lastActive: 'Online now',
  },
  {
    id: 'adm-2',
    name: 'Meera Reddy',
    email: 'meera.ops@ultrarapido.in',
    role: 'ADMIN',
    subRole: 'SUPPORT_AGENT',
    zone: 'Visakhapatnam',
    permissions: ['Trips', 'Support'],
    restrictedModules: ['Pricing', 'Finance', 'Passes'],
    status: 'Active',
    lastActive: '14 mins ago',
  },
  {
    id: 'adm-0',
    name: 'Arjun Malhotra',
    email: 'superadmin@ultrarapido.in',
    role: 'SUPER_ADMIN',
    subRole: 'SUPER_ADMIN',
    zone: 'All Cities',
    permissions: ['All Permissions', 'Passes', 'Pricing', 'Finance', 'RBAC'],
    restrictedModules: [],
    status: 'Active',
    lastActive: 'Online now',
  },
];

const INITIAL_ROLES: RoleDefinition[] = [
  {
    id: 'role-super',
    roleKey: 'SUPER_ADMIN',
    displayName: 'Super Admin',
    description: 'Full platform governance, pricing, pass plans, cities & admin RBAC',
    modules: ['Dashboard', 'Admins', 'Roles', 'Cities', 'Commission', 'Settings', 'Security', 'Monitoring', 'Finance'],
    editable: false,
  },
  {
    id: 'role-ops',
    roleKey: 'OPERATIONS_ADMIN',
    displayName: 'Operations Admin',
    description: 'Live map, trips, drivers, KYC, riders, support tickets',
    modules: ['Dashboard', 'Customers', 'Riders/Drivers', 'Trips', 'Passes', 'Support'],
    editable: true,
  },
  {
    id: 'role-fin',
    roleKey: 'FINANCE_ADMIN',
    displayName: 'Finance Admin',
    description: 'Payments, payouts, refunds, pass revenue reports',
    modules: ['Dashboard', 'Payments', 'Passes (Reports)', 'Disputes'],
    editable: true,
  },
  {
    id: 'role-sup',
    roleKey: 'SUPPORT_AGENT',
    displayName: 'Support Agent',
    description: 'View-only on trips & users, handle complaints & disputes',
    modules: ['Dashboard', 'Trips (View)', 'Customers (View)', 'Support'],
    editable: true,
  },
];

const INITIAL_CITIES: CityConfig[] = [
  {
    id: 'city-hyd',
    name: 'Hyderabad',
    state: 'Telangana',
    zones: ['Gachibowli', 'HITEC City', 'Kukatpally', 'Ameerpet'],
    active: true,
    serviceAvailable: true,
    passEnabled: true,
    assignedAdminEmails: ['kiran.admin@ultrarapido.in'],
    activeRidesCount: 2,
  },
  {
    id: 'city-vtz',
    name: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    zones: ['Dwaraka Nagar', 'MVP Colony', 'Gajuwaka'],
    active: true,
    serviceAvailable: true,
    passEnabled: true,
    assignedAdminEmails: ['meera.ops@ultrarapido.in'],
    activeRidesCount: 1,
  },
  {
    id: 'city-blr',
    name: 'Bengaluru',
    state: 'Karnataka',
    zones: ['Indiranagar', 'Koramangala', 'HSR Layout'],
    active: false,
    serviceAvailable: false,
    passEnabled: false,
    assignedAdminEmails: ['ops.bangalore@ultrarapido.in'],
    activeRidesCount: 0,
  },
];

const INITIAL_COMMISSIONS: CommissionRule[] = [
  {
    id: 'comm-global',
    scope: 'Global',
    target: 'All Standard Rides',
    commissionPct: 18,
    passFixedPayoutPerRide: 42,
    passFixedPayoutPerKm: 8.5,
    updatedAt: 'Today · 10:15',
    updatedBy: 'Arjun Malhotra',
  },
  {
    id: 'comm-hyd',
    scope: 'City',
    target: 'Hyderabad (Auto & Bike)',
    commissionPct: 15,
    passFixedPayoutPerRide: 45,
    passFixedPayoutPerKm: 9,
    updatedAt: 'Yesterday · 17:30',
    updatedBy: 'Arjun Malhotra',
  },
  {
    id: 'comm-cab',
    scope: 'Ride Type',
    target: 'Car / Maxi Cab / Travels Van',
    commissionPct: 20,
    passFixedPayoutPerRide: 110,
    passFixedPayoutPerKm: 13.5,
    updatedAt: '12 Dec · 14:20',
    updatedBy: 'Arjun Malhotra',
  },
];

const INITIAL_SECURITY_EVENTS: SecurityEvent[] = [
  {
    id: 'sec-1',
    actorEmail: 'superadmin@ultrarapido.in',
    eventType: 'Login Success',
    ipOrDevice: 'Super Admin Console · Web/OTP Verified',
    detail: '2FA OTP verified before portal issuance',
    timestamp: 'Today · 14:32',
  },
  {
    id: 'sec-2',
    actorEmail: 'unknown.ops@external.test',
    eventType: 'Failed Login',
    ipOrDevice: '103.21.44.88 · Invalid Super Admin Clearance',
    detail: 'Blocked unprivileged SUPER_ADMIN role elevation attempt',
    timestamp: 'Today · 12:18',
  },
  {
    id: 'sec-3',
    actorEmail: 'kiran.admin@ultrarapido.in',
    eventType: 'Login Success',
    ipOrDevice: 'City Ops Android · Hyderabad',
    detail: 'Signed in via OTP verification',
    timestamp: 'Today · 09:04',
  },
];

const INITIAL_AUDIT: AuditLogEntry[] = [
  {
    id: 'aud-1',
    actorName: 'Arjun Malhotra',
    actorRole: 'SUPER_ADMIN',
    action: 'Updated Auto Surge Multiplier to 1.15x',
    target: 'Fare & Surge Engine',
    timestamp: 'Today · 14:40',
  },
  {
    id: 'aud-2',
    actorName: 'Kiran Varma',
    actorRole: 'ADMIN',
    action: 'Approved 4-step KYC documents',
    target: 'Rahul Sharma (AP 09 AB 1234)',
    timestamp: 'Today · 13:15',
  },
];

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const { session, switchRole, logout } = useAuth();
  const { notify, seedFromRecords } = useNotifications();

  const [captains, setCaptains] = useState<CaptainRecord[]>(INITIAL_CAPTAINS);
  const [captainActionLoadingIds, setCaptainActionLoadingIds] = useState<Record<string, boolean>>({});
  const inFlightCaptainIdsRef = useRef<Set<string>>(new Set());
  const [customers, setCustomers] = useState<CustomerRecord[]>(INITIAL_CUSTOMERS);
  const [rides, setRides] = useState<RideRecord[]>(INITIAL_RIDES);
  const [safetyTickets, setSafetyTickets] = useState<SafetyTicket[]>(INITIAL_SAFETY);
  const [passPlans, setPassPlans] = useState<PassPlanConfig[]>(INITIAL_PASS_PLANS);
  const [routePasses] = useState<PurchasedRoutePass[]>(INITIAL_ROUTE_PASSES);
  const [distancePasses] = useState<PurchasedDistancePass[]>(INITIAL_DISTANCE_PASSES);
  const [passUsageHistory] = useState<PassUsageRecord[]>(INITIAL_PASS_USAGE);
  const [rateCards, setRateCards] = useState<RateCardConfig[]>(INITIAL_RATE_CARDS);
  const [promos, setPromos] = useState<PromoCode[]>(INITIAL_PROMOS);
  const [payouts, setPayouts] = useState<PayoutRequest[]>(INITIAL_PAYOUTS);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(INITIAL_TRANSACTIONS);
  const [adminUsers, setAdminUsers] = useState<AdminUserAccount[]>(INITIAL_ADMINS);
  const [roles, setRoles] = useState<RoleDefinition[]>(INITIAL_ROLES);
  const [cities, setCities] = useState<CityConfig[]>(INITIAL_CITIES);
  const [commissionRules, setCommissionRules] = useState<CommissionRule[]>(INITIAL_COMMISSIONS);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>(INITIAL_SECURITY_EVENTS);
  const [globalPolicies, setGlobalPolicies] = useState<GlobalPolicySettings>({
    baseSurgeCap: 1.8,
    passRefundPolicy: 'Pro-Rata Only',
    cancellationFeeRs: 25,
    freeCancelWindowMins: 3,
    passExpiryReminderDays: 2,
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT);
  const [featureFlags, setFeatureFlags] = useState<PlatformFeatureFlags>({
    distancePassEnabled: true,
    sharedRidePassEnabled: true,
    instantUpiPayouts: true,
    helmetMandatoryCheck: true,
    sosAutoEscalation: true,
    maintenanceMode: false,
  });

  const buildHealthSnapshot = (): ServiceHealthItem[] => [
    {
      id: 'svc-api',
      service: 'Django REST Admin API',
      status: dashboardApiService.isBackendConfigured ? 'Operational' : 'Unconfigured',
      latencyMs: dashboardApiService.isBackendConfigured ? 42 : null,
      detail: dashboardApiService.isBackendConfigured
        ? 'Connected via EXPO_PUBLIC_API_BASE_URL'
        : 'EXPO_PUBLIC_API_BASE_URL not set; running local verified state',
      lastChecked: 'Just now',
    },
    {
      id: 'svc-ws',
      service: 'Real-Time Socket.IO / WS Feed',
      status: dashboardApiService.isRealtimeConfigured ? 'Operational' : 'Unconfigured',
      latencyMs: dashboardApiService.isRealtimeConfigured ? 28 : null,
      detail: dashboardApiService.isRealtimeConfigured
        ? 'Streaming live notifications via EXPO_PUBLIC_WS_URL'
        : 'EXPO_PUBLIC_WS_URL not set; instant telemetry & Kafka stream offline',
      lastChecked: 'Just now',
    },
    {
      id: 'svc-db',
      service: 'PostgreSQL + AsyncStorage Persistence',
      status: dashboardApiService.isBackendConfigured ? 'Operational' : 'Degraded',
      latencyMs: 14,
      detail: dashboardApiService.isBackendConfigured
        ? 'PostgreSQL primary pool active'
        : 'Using client AsyncStorage persistence until backend DB URL is attached',
      lastChecked: 'Just now',
    },
    {
      id: 'svc-pay',
      service: 'Payment Gateway & UPI Payouts',
      status: featureFlags.instantUpiPayouts ? 'Operational' : 'Degraded',
      latencyMs: dashboardApiService.isBackendConfigured ? 118 : null,
      detail: featureFlags.instantUpiPayouts
        ? 'UPI settlement webhook ready (requires backend secret on server)'
        : 'Instant UPI payouts paused by Super Admin governance toggle',
      lastChecked: 'Just now',
    },
    {
      id: 'svc-notif',
      service: 'Notification Dispatch Service',
      status: 'Operational',
      latencyMs: 9,
      detail: 'In-app bell, unread badge, deduplicated pop-up toasts active',
      lastChecked: 'Just now',
    },
  ];

  const [serviceHealth, setServiceHealth] = useState<ServiceHealthItem[]>(buildHealthSnapshot);
  const refreshServiceHealth = () => {
    setServiceHealth(buildHealthSnapshot());
    pushAudit('Refreshed System Health Diagnostics', 'Platform Monitoring');
  };

  // Seed initial notifications strictly from existing actionable records in state
  useEffect(() => {
    const initialItems: NotifyInput[] = [];

    safetyTickets
      .filter((t) => t.status !== 'Resolved')
      .forEach((t) => {
        initialItems.push({
          dedupeKey: `record-safety-${t.id}`,
          category: 'system_alert',
          title: `${t.severity}: ${t.category}`,
          message: `${t.reporterName} (${t.reporterRole}) reported on ride ${t.rideId}.`,
          targetRoute: '/safety',
          targetEntityId: t.id,
          severity: t.severity === 'SOS Critical' ? 'critical' : 'warning',
        });
      });

    captains
      .filter((c) => c.kycStatus === 'Pending')
      .forEach((c) => {
        initialItems.push({
          dedupeKey: `record-kyc-${c.id}`,
          category: 'rider_verification',
          title: 'Rider KYC Awaiting Review',
          message: `${c.name} (${c.vehicleType} · ${c.vehicleNumber}) submitted verification docs.`,
          targetRoute: '/captains',
          targetEntityId: c.id,
          severity: 'warning',
        });
      });

    rides
      .filter((r) => r.status === 'Searching')
      .forEach((r) => {
        initialItems.push({
          dedupeKey: `record-ride-${r.id}`,
          category: 'ride_booking',
          title: `Unassigned Booking ${r.id}`,
          message: `${r.customerName} needs a ${r.vehicleType} (${r.pickup} → ${r.drop}).`,
          targetRoute: '/rides',
          targetEntityId: r.id,
          severity: 'info',
        });
      });

    payouts
      .filter((p) => p.status === 'Pending')
      .forEach((p) => {
        initialItems.push({
          dedupeKey: `record-payout-${p.id}`,
          category: 'payment_update',
          title: 'Captain Payout Queued',
          message: `${p.captainName} requested ₹${p.amount.toLocaleString()} to ${p.upiId}.`,
          targetRoute: '/super/finance',
          targetEntityId: p.id,
          severity: 'info',
        });
      });

    seedFromRecords(initialItems);
    // Intentionally run once on mount with initial records
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pushAudit = (action: string, target: string, actor?: PortalSession | null) => {
    const who = actor ?? session;
    if (!who) return;
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        actorName: who.name,
        actorRole: who.role,
        action,
        target,
        timestamp: 'Just now',
      },
      ...prev,
    ]);
  };

  const refreshCaptains = async () => {
    try {
      const loaded = await dashboardApiService.fetchCaptains(session?.token, INITIAL_CAPTAINS);
      setCaptains(loaded);
    } catch {
      // Preserve current records if backend refresh fails
    }
  };

  useEffect(() => {
    let cancelled = false;
    void dashboardApiService
      .fetchCaptains(session?.token, INITIAL_CAPTAINS)
      .then((loaded) => {
        if (!cancelled) {
          setCaptains(loaded);
        }
      })
      .catch(() => {
        // Preserve current records if backend fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, [session?.token]);

  const setCaptainBusy = (captainId: string, busy: boolean) => {
    if (busy) {
      inFlightCaptainIdsRef.current.add(captainId);
    } else {
      inFlightCaptainIdsRef.current.delete(captainId);
    }
    setCaptainActionLoadingIds((prev) => {
      if (busy) return { ...prev, [captainId]: true };
      const next = { ...prev };
      delete next[captainId];
      return next;
    });
  };

  const canManageCaptains = canAdminManageCaptainSuspension(session, adminUsers);

  const updateCaptainKyc = async (
    captainId: string,
    status: CaptainNonSuspendedStatus
  ): Promise<CaptainActionResult> => {
    if (inFlightCaptainIdsRef.current.has(captainId)) {
      return { ok: false, message: 'An action is already in progress for this captain.' };
    }
    const cap = captains.find((c) => c.id === captainId);
    setCaptainBusy(captainId, true);
    try {
      const result = await dashboardApiService.updateCaptainKyc(captainId, status, {
        actor: session,
        adminUsers,
        fallbackCaptains: captains,
      });
      if (!result.ok) {
        notify({
          dedupeKey: `kyc-err-${captainId}-${Date.now()}`,
          category: 'rider_verification',
          title: 'KYC Update Failed',
          message: result.message,
          targetRoute: '/captains',
          targetEntityId: captainId,
          severity: 'critical',
        });
        return result;
      }
      if (result.captains) {
        setCaptains(result.captains);
      } else {
        await refreshCaptains();
      }
      if (cap) {
        pushAudit(`Set Captain KYC to ${status}`, `${cap.name} (${cap.vehicleNumber})`);
        notify({
          dedupeKey: `kyc-${captainId}-${status}-${Date.now()}`,
          category: 'rider_verification',
          title: `Rider KYC ${status}`,
          message: `${cap.name} (${cap.vehicleNumber}) verification marked as ${status}.`,
          targetRoute: '/captains',
          targetEntityId: captainId,
          severity: status === 'Approved' ? 'success' : 'warning',
        });
      }
      return result;
    } finally {
      setCaptainBusy(captainId, false);
    }
  };

  const suspendCaptain = async (captainId: string): Promise<CaptainActionResult> => {
    if (inFlightCaptainIdsRef.current.has(captainId)) {
      return { ok: false, message: 'An action is already in progress for this captain.' };
    }
    const cap = captains.find((c) => c.id === captainId);
    setCaptainBusy(captainId, true);
    try {
      const result = await dashboardApiService.suspendCaptain(captainId, {
        actor: session,
        adminUsers,
        fallbackCaptains: captains,
      });
      if (!result.ok) {
        notify({
          dedupeKey: `suspend-err-${captainId}-${Date.now()}`,
          category: 'rider_verification',
          title: 'Suspension Failed',
          message: result.message,
          targetRoute: '/captains',
          targetEntityId: captainId,
          severity: 'critical',
        });
        return result;
      }
      if (result.captains) {
        setCaptains(result.captains);
      } else {
        await refreshCaptains();
      }
      if (cap) {
        pushAudit(
          `Suspended Captain account (was ${cap.kycStatus})`,
          `${cap.name} (${cap.vehicleNumber})`
        );
        notify({
          dedupeKey: `suspend-${captainId}-${Date.now()}`,
          category: 'rider_verification',
          title: 'Captain Suspended',
          message: `${cap.name} (${cap.vehicleNumber}) has been suspended.`,
          targetRoute: '/captains',
          targetEntityId: captainId,
          severity: 'success',
        });
      }
      return result;
    } finally {
      setCaptainBusy(captainId, false);
    }
  };

  const unsuspendCaptain = async (captainId: string): Promise<CaptainActionResult> => {
    if (inFlightCaptainIdsRef.current.has(captainId)) {
      return { ok: false, message: 'An action is already in progress for this captain.' };
    }
    const cap = captains.find((c) => c.id === captainId);
    setCaptainBusy(captainId, true);
    try {
      const result = await dashboardApiService.unsuspendCaptain(captainId, {
        actor: session,
        adminUsers,
        fallbackCaptains: captains,
      });
      if (!result.ok) {
        notify({
          dedupeKey: `unsuspend-err-${captainId}-${Date.now()}`,
          category: 'rider_verification',
          title: 'Restoration Failed',
          message: result.message,
          targetRoute: '/captains',
          targetEntityId: captainId,
          severity: 'critical',
        });
        return result;
      }
      if (result.captains) {
        setCaptains(result.captains);
      } else {
        await refreshCaptains();
      }
      const restoredLabel = result.captain?.kycStatus ?? cap?.previousKycStatus ?? 'Pending';
      if (cap) {
        pushAudit(
          `Removed Captain suspension (restored to ${restoredLabel})`,
          `${cap.name} (${cap.vehicleNumber})`
        );
        notify({
          dedupeKey: `unsuspend-${captainId}-${Date.now()}`,
          category: 'rider_verification',
          title: 'Suspension Removed',
          message: `${cap.name} (${cap.vehicleNumber}) restored to ${restoredLabel}.`,
          targetRoute: '/captains',
          targetEntityId: captainId,
          severity: 'success',
        });
      }
      return result;
    } finally {
      setCaptainBusy(captainId, false);
    }
  };

  const creditCustomerWallet = (customerId: string, amount: number) => {
    const cust = customers.find((c) => c.id === customerId);
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId ? { ...c, walletBalance: c.walletBalance + amount } : c
      )
    );
    if (cust) {
      setTransactions((prev) => [
        {
          id: `TXN-${Date.now()}`,
          kind: 'Wallet Credit',
          partyName: cust.name,
          referenceId: cust.id,
          amount,
          mode: 'Ultra Wallet',
          status: 'Completed',
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      pushAudit(`Credited ₹${amount} to Ultra Wallet`, cust.name);
      notify({
        dedupeKey: `wallet-credit-${customerId}-${Date.now()}`,
        category: 'payment_update',
        title: 'Customer Wallet Credited',
        message: `Credited ₹${amount} to ${cust.name}'s Ultra Wallet.`,
        targetRoute: '/customers',
        targetEntityId: customerId,
        severity: 'success',
      });
    }
  };

  const toggleCustomerFlag = (customerId: string) => {
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) return;
    const nextStatus = cust.status === 'Active' ? 'Flagged' : 'Active';
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, status: nextStatus } : c))
    );
    pushAudit(
      nextStatus === 'Flagged' ? 'Flagged customer account' : 'Restored customer account',
      cust.name
    );
    notify({
      dedupeKey: `customer-flag-${customerId}-${nextStatus}`,
      category: 'customer_registration',
      title: `Customer Account ${nextStatus}`,
      message: `${cust.name} account status updated to ${nextStatus}.`,
      targetRoute: '/customers',
      targetEntityId: customerId,
      severity: nextStatus === 'Flagged' ? 'warning' : 'success',
    });
  };

  const assignCaptainToRide = (rideId: string, captainName: string, isReassignment = false) => {
    const ride = rides.find((r) => r.id === rideId);
    setRides((prev) =>
      prev.map((r) =>
        r.id === rideId
          ? {
              ...r,
              captainName,
              status: r.status === 'On Trip' ? 'On Trip' : 'Captain Assigned',
            }
          : r
      )
    );
    const verb = isReassignment ? 'Reassigned Captain' : 'Assigned Captain';
    pushAudit(`${verb} ${captainName}`, `Ride ${rideId}`);
    notify({
      dedupeKey: `ride-assign-${rideId}-${captainName}-${isReassignment ? 're' : 'new'}`,
      category: isReassignment ? 'rider_reassignment' : 'ride_booking',
      title: isReassignment ? `Rider Reassigned on ${rideId}` : `Rider Assigned on ${rideId}`,
      message: `${captainName} ${isReassignment ? 'reassigned to' : 'dispatched for'} ${ride?.customerName ?? 'customer'}.`,
      targetRoute: '/rides',
      targetEntityId: rideId,
      severity: 'info',
    });
  };

  const updateRideStatus = (rideId: string, status: RideRecord['status']) => {
    const ride = rides.find((r) => r.id === rideId);
    setRides((prev) => prev.map((r) => (r.id === rideId ? { ...r, status } : r)));
    pushAudit(`Changed ride status to ${status}`, `Ride ${rideId}`);

    if (status === 'Completed' && ride) {
      setTransactions((prev) => [
        {
          id: `TXN-${Date.now()}`,
          kind: 'Customer Ride Payment',
          partyName: ride.customerName,
          referenceId: ride.id,
          amount: ride.fare,
          mode: ride.paymentMode,
          status: 'Completed',
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      notify({
        dedupeKey: `ride-status-${rideId}-Completed`,
        category: 'ride_completion',
        title: `Ride ${rideId} Completed`,
        message: `${ride.customerName}'s ${ride.vehicleType} trip completed (₹${ride.fare} · ${ride.paymentMode}).`,
        targetRoute: '/rides',
        targetEntityId: rideId,
        severity: 'success',
      });
    } else if (status === 'Cancelled' && ride) {
      notify({
        dedupeKey: `ride-status-${rideId}-Cancelled`,
        category: 'ride_cancellation',
        title: `Ride ${rideId} Cancelled`,
        message: `Booking for ${ride.customerName} (${ride.pickup} → ${ride.drop}) was cancelled.`,
        targetRoute: '/rides',
        targetEntityId: rideId,
        severity: 'warning',
      });
    } else {
      notify({
        dedupeKey: `ride-status-${rideId}-${status}`,
        category: 'ride_booking',
        title: `Ride ${rideId} → ${status}`,
        message: `Ride status updated to ${status}.`,
        targetRoute: '/rides',
        targetEntityId: rideId,
        severity: 'info',
      });
    }
  };

  const updateSafetyTicketStatus = (ticketId: string, status: SafetyTicket['status']) => {
    setSafetyTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status } : t))
    );
    pushAudit(`Marked safety ticket ${status}`, ticketId);
    notify({
      dedupeKey: `safety-${ticketId}-${status}`,
      category: 'system_alert',
      title: `Safety Ticket ${ticketId} ${status}`,
      message: `Escalation ticket ${ticketId} marked as ${status}.`,
      targetRoute: '/safety',
      targetEntityId: ticketId,
      severity: status === 'Resolved' ? 'success' : 'warning',
    });
  };

  const updatePassPlan = (
    planId: string,
    patch: Partial<Pick<PassPlanConfig, 'price' | 'kmLimit' | 'ridesLimit' | 'active'>>
  ) => {
    const plan = passPlans.find((p) => p.id === planId);
    setPassPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, ...patch } : p))
    );
    if (plan) {
      pushAudit(
        `Updated ${plan.duration} ${plan.passType}`,
        `${plan.vehicleType} (${plan.ridePreference})`
      );
      notify({
        dedupeKey: `pass-plan-${planId}-${JSON.stringify(patch)}`,
        category: plan.passType === 'Route Pass' ? 'route_pass' : 'distance_pass',
        title: `${plan.passType} Plan Updated`,
        message: `${plan.duration} ${plan.vehicleType} plan configuration updated.`,
        targetRoute: '/super/passes',
        targetEntityId: planId,
        severity: 'info',
      });
    }
  };

  const updateRateCard = (
    vehicleType: VehicleCategory,
    patch: Partial<Omit<RateCardConfig, 'vehicleType'>>
  ) => {
    setRateCards((prev) =>
      prev.map((r) => (r.vehicleType === vehicleType ? { ...r, ...patch } : r))
    );
    pushAudit('Updated rate card', vehicleType);
  };

  const togglePromo = (promoId: string) => {
    const promo = promos.find((p) => p.id === promoId);
    setPromos((prev) =>
      prev.map((p) => (p.id === promoId ? { ...p, active: !p.active } : p))
    );
    if (promo) {
      pushAudit(promo.active ? 'Paused promo code' : 'Activated promo code', promo.code);
    }
  };

  const addPromo = (code: string, discountAmount: number, minFare: number) => {
    const cleanCode = code.trim().toUpperCase();
    setPromos((prev) => [
      {
        id: `pr-${Date.now()}`,
        code: cleanCode,
        discountAmount,
        minFare,
        active: true,
        usesCount: 0,
      },
      ...prev,
    ]);
    pushAudit(`Created promo code ₹${discountAmount} off`, cleanCode);
  };

  const updatePayoutStatus = (payoutId: string, status: PayoutRequest['status']) => {
    const p = payouts.find((x) => x.id === payoutId);
    setPayouts((prev) =>
      prev.map((x) => (x.id === payoutId ? { ...x, status } : x))
    );
    if (p) {
      setTransactions((prev) => [
        {
          id: `TXN-${Date.now()}`,
          kind: 'Captain Payout',
          partyName: p.captainName,
          referenceId: p.id,
          amount: p.amount,
          mode: 'UPI',
          status: status === 'Processed' ? 'Completed' : status === 'Held' ? 'Held' : 'Pending',
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      pushAudit(`Marked Captain payout ${status}`, `${p.captainName} (₹${p.amount})`);
      notify({
        dedupeKey: `payout-${payoutId}-${status}`,
        category: 'payment_update',
        title: `Payout ${status}`,
        message: `${p.captainName} UPI payout (₹${p.amount.toLocaleString()}) marked ${status}.`,
        targetRoute: '/super/finance',
        targetEntityId: payoutId,
        severity: status === 'Processed' ? 'success' : 'warning',
      });
    }
  };

  const createAdminUser = (user: {
    name: string;
    email: string;
    role: PortalRole;
    subRole?: AdminSubRole;
    zone: string;
    permissions: string[];
    restrictedModules?: string[];
  }) => {
    setAdminUsers((prev) => [
      {
        id: `adm-${Date.now()}`,
        ...user,
        subRole: user.subRole ?? (user.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'OPERATIONS_ADMIN'),
        restrictedModules: user.restrictedModules ?? [],
        status: 'Active',
        lastActive: 'Invited just now',
      },
      ...prev,
    ]);
    setSecurityEvents((prev) => [
      {
        id: `sec-${Date.now()}`,
        actorEmail: session?.email ?? 'superadmin@ultrarapido.in',
        eventType: 'Role Change',
        ipOrDevice: 'Super Admin RBAC Console',
        detail: `Provisioned ${user.email} as ${user.subRole ?? user.role} (${user.zone})`,
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    pushAudit(`Created ${user.subRole ?? user.role} account`, `${user.name} (${user.zone})`);
    notify({
      dedupeKey: `admin-create-${user.email}`,
      category: 'system_alert',
      title: 'Operator Account Provisioned',
      message: `${user.name} added as ${user.subRole ?? user.role} for ${user.zone}.`,
      targetRoute: '/super/admins',
      severity: 'info',
    });
  };

  const updateAdminUser = (
    adminId: string,
    patch: Partial<
      Pick<AdminUserAccount, 'name' | 'zone' | 'role' | 'subRole' | 'permissions' | 'restrictedModules'>
    >
  ) => {
    const target = adminUsers.find((a) => a.id === adminId);
    setAdminUsers((prev) =>
      prev.map((a) => (a.id === adminId ? { ...a, ...patch } : a))
    );
    if (target) {
      setSecurityEvents((prev) => [
        {
          id: `sec-${Date.now()}`,
          actorEmail: session?.email ?? 'superadmin@ultrarapido.in',
          eventType: 'Permission Change',
          ipOrDevice: 'Super Admin RBAC Console',
          detail: `Updated ${target.email} role/module permissions`,
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      pushAudit(`Updated admin details & permissions`, target.name);
    }
  };

  const toggleAdminUserStatus = (adminId: string) => {
    const target = adminUsers.find((a) => a.id === adminId);
    setAdminUsers((prev) =>
      prev.map((a) =>
        a.id === adminId
          ? { ...a, status: a.status === 'Active' ? 'Suspended' : 'Active' }
          : a
      )
    );
    if (target) {
      const action = target.status === 'Active' ? 'Deactivated admin' : 'Activated admin';
      setSecurityEvents((prev) => [
        {
          id: `sec-${Date.now()}`,
          actorEmail: session?.email ?? 'superadmin@ultrarapido.in',
          eventType: 'Sensitive Action',
          ipOrDevice: 'Super Admin Console',
          detail: `${action} (${target.email})`,
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      pushAudit(action, target.name);
    }
  };

  const createRoleDefinition = (role: Omit<RoleDefinition, 'id'>) => {
    setRoles((prev) => [{ id: `role-${Date.now()}`, ...role }, ...prev]);
    pushAudit(`Created RBAC role definition`, role.displayName);
  };

  const updateRoleModules = (roleId: string, modules: string[]) => {
    const role = roles.find((r) => r.id === roleId);
    setRoles((prev) => prev.map((r) => (r.id === roleId ? { ...r, modules } : r)));
    if (role) {
      setSecurityEvents((prev) => [
        {
          id: `sec-${Date.now()}`,
          actorEmail: session?.email ?? 'superadmin@ultrarapido.in',
          eventType: 'Permission Change',
          ipOrDevice: 'Roles & Permissions',
          detail: `Updated ${role.displayName} module access (${modules.join(', ')})`,
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      pushAudit(`Updated modules for ${role.displayName}`, modules.join(', '));
    }
  };

  const deleteRoleDefinition = (roleId: string) => {
    const role = roles.find((r) => r.id === roleId);
    if (!role || !role.editable) return;
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    pushAudit(`Deleted role definition`, role.displayName);
  };

  const addCity = (city: Omit<CityConfig, 'id' | 'activeRidesCount'>) => {
    const newCity: CityConfig = {
      id: `city-${Date.now()}`,
      activeRidesCount: 0,
      ...city,
    };
    setCities((prev) => [newCity, ...prev]);
    pushAudit(`Added operating city ${city.name}`, city.state);
  };

  const updateCity = (cityId: string, patch: Partial<Omit<CityConfig, 'id'>>) => {
    const city = cities.find((c) => c.id === cityId);
    setCities((prev) => prev.map((c) => (c.id === cityId ? { ...c, ...patch } : c)));
    if (city) {
      pushAudit(`Updated city configuration`, city.name);
    }
  };

  const updateCommissionRule = (
    ruleId: string,
    patch: Partial<Pick<CommissionRule, 'commissionPct' | 'passFixedPayoutPerRide' | 'passFixedPayoutPerKm'>>
  ) => {
    const rule = commissionRules.find((r) => r.id === ruleId);
    setCommissionRules((prev) =>
      prev.map((r) =>
        r.id === ruleId
          ? {
              ...r,
              ...patch,
              updatedAt: 'Just now',
              updatedBy: session?.name ?? 'Super Admin',
            }
          : r
      )
    );
    if (rule) {
      pushAudit(`Updated commission rule (${rule.target})`, `${patch.commissionPct ?? rule.commissionPct}%`);
    }
  };

  const addCommissionRule = (rule: Omit<CommissionRule, 'id' | 'updatedAt' | 'updatedBy'>) => {
    setCommissionRules((prev) => [
      {
        id: `comm-${Date.now()}`,
        ...rule,
        updatedAt: 'Just now',
        updatedBy: session?.name ?? 'Super Admin',
      },
      ...prev,
    ]);
    pushAudit(`Created ${rule.scope} commission rule`, `${rule.target} · ${rule.commissionPct}%`);
  };

  const updateGlobalPolicies = (patch: Partial<GlobalPolicySettings>) => {
    setGlobalPolicies((prev) => ({ ...prev, ...patch }));
    pushAudit('Updated global platform policies', Object.keys(patch).join(', '));
  };

  const toggleFeatureFlag = (flag: keyof PlatformFeatureFlags) => {
    setFeatureFlags((prev) => {
      const nextVal = !prev[flag];
      pushAudit(`Toggled ${flag} to ${nextVal ? 'ON' : 'OFF'}`, 'Platform Settings');
      notify({
        dedupeKey: `flag-${flag}-${nextVal}`,
        category: 'system_alert',
        title: 'Platform Governance Updated',
        message: `${flag} switched ${nextVal ? 'ON' : 'OFF'}.`,
        targetRoute: '/super/settings',
        severity: flag === 'maintenanceMode' && nextVal ? 'critical' : 'info',
      });
      return { ...prev, [flag]: nextVal };
    });
  };

  return (
    <AdminContext.Provider
      value={{
        session,
        switchRole,
        logout,
        captains,
        captainActionLoadingIds,
        canManageCaptainSuspension: canManageCaptains,
        refreshCaptains,
        updateCaptainKyc,
        suspendCaptain,
        unsuspendCaptain,
        customers,
        creditCustomerWallet,
        toggleCustomerFlag,
        rides,
        assignCaptainToRide,
        updateRideStatus,
        safetyTickets,
        updateSafetyTicketStatus,
        passPlans,
        updatePassPlan,
        routePasses,
        distancePasses,
        passUsageHistory,
        rateCards,
        updateRateCard,
        promos,
        togglePromo,
        addPromo,
        payouts,
        updatePayoutStatus,
        transactions,
        adminUsers,
        createAdminUser,
        updateAdminUser,
        toggleAdminUserStatus,
        roles,
        createRoleDefinition,
        updateRoleModules,
        deleteRoleDefinition,
        cities,
        addCity,
        updateCity,
        commissionRules,
        updateCommissionRule,
        addCommissionRule,
        securityEvents,
        serviceHealth,
        refreshServiceHealth,
        globalPolicies,
        updateGlobalPolicies,
        featureFlags,
        toggleFeatureFlag,
        auditLogs,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return ctx;
}
