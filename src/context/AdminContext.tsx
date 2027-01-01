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
  PassRequestMonitorItem,
  PassRouteConfig,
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
  SubstituteDriverEvent,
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
  updateCustomerStatus: (customerId: string, status: CustomerRecord['status']) => void;

  rides: RideRecord[];
  assignCaptainToRide: (rideId: string, captainName: string, isReassignment?: boolean) => void;
  updateRideStatus: (rideId: string, status: RideRecord['status']) => void;
  resolveRideDispute: (rideId: string, disputeStatus: 'Open' | 'Resolved', reason?: string) => void;

  safetyTickets: SafetyTicket[];
  updateSafetyTicketStatus: (
    ticketId: string,
    status: SafetyTicket['status'],
    resolutionNote?: string
  ) => void;
  assignSafetyTicket: (ticketId: string, assignee: string) => void;

  passPlans: PassPlanConfig[];
  createPassPlan: (plan: Omit<PassPlanConfig, 'id'>) => void;
  updatePassPlan: (
    planId: string,
    patch: Partial<
      Pick<
        PassPlanConfig,
        'name' | 'price' | 'validityDays' | 'kmLimit' | 'ridesLimit' | 'maxDistancePerRideKm' | 'dailyRideCap' | 'active'
      >
    >
  ) => void;

  passRoutes: PassRouteConfig[];
  addPassRoute: (route: Omit<PassRouteConfig, 'id'>) => void;
  togglePassRoute: (routeId: string) => void;

  routePasses: PurchasedRoutePass[];
  distancePasses: PurchasedDistancePass[];
  passUsageHistory: PassUsageRecord[];
  passRequests: PassRequestMonitorItem[];
  substituteEvents: SubstituteDriverEvent[];
  extendPassValidity: (passId: string, passType: 'Route Pass' | 'Distance Pass', extraDays: number) => void;
  addBonusPassAllowance: (passId: string, passType: 'Route Pass' | 'Distance Pass', bonusAmount: number) => void;
  cancelAndRefundPass: (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    mode: 'full' | 'pro-rata'
  ) => void;
  assignFixedDriverToPass: (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    captainId: string,
    captainName: string
  ) => void;
  updateRoutePassSchedule: (
    passId: string,
    patch: Pick<PurchasedRoutePass, 'scheduleWindow' | 'pickupLocation' | 'dropLocation'>
  ) => void;
  toggleDistanceOverrunPolicy: (passId: string) => void;
  assignSubstituteForEvent: (eventId: string, substituteName: string, penaltyAmount: number) => void;
  updatePassRequestStatus: (
    requestId: string,
    action: 'accept' | 'reassign' | 'expire' | 'verify_otp',
    riderName?: string
  ) => void;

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
  recordDriverPenalty: (captainName: string, amount: number, reason: string) => void;

  transactions: PaymentTransaction[];
  resolvePaymentDispute: (txnId: string, note: string) => void;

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
    pickup: 'Gachibowli Circle',
    drop: 'HITEC City, Cyber Towers',
    vehicleType: 'Auto',
    fare: 150,
    distanceKm: 6.2,
    durationMins: 18,
    fareBreakdown: {
      baseFare: 25,
      distanceFare: 74,
      timeFare: 36,
      waitingCharge: 15,
      surgeAmount: 0,
      passDiscount: 0,
    },
    pin: '3628',
    otpStatus: 'Verified',
    paymentMode: 'Ultra Pass',
    status: 'On Trip',
    passApplied: true,
    disputeStatus: 'None',
    dateBucket: 'Today',
    createdAt: '2 mins ago',
    zone: 'Hyderabad',
  },
  {
    id: 'UR-9042',
    customerName: 'Ananya Rao',
    captainName: null,
    pickup: 'Kukatpally Y Junction',
    drop: 'Ameerpet Metro Station',
    vehicleType: 'Bike',
    fare: 48,
    distanceKm: 5.4,
    durationMins: 14,
    fareBreakdown: {
      baseFare: 15,
      distanceFare: 24,
      timeFare: 9,
      waitingCharge: 0,
      surgeAmount: 0,
      passDiscount: 0,
    },
    pin: '4910',
    otpStatus: 'Pending',
    paymentMode: 'Ultra Wallet',
    status: 'Searching',
    passApplied: false,
    disputeStatus: 'None',
    dateBucket: 'Today',
    createdAt: 'Just now',
    zone: 'Hyderabad',
  },
  {
    id: 'UR-9040',
    customerName: 'Vikram Nair',
    captainName: 'Rahul Sharma',
    pickup: 'Madhapur Image Hospital',
    drop: 'Jubilee Hills Checkpost',
    vehicleType: 'Bike Lite',
    fare: 85,
    distanceKm: 7.1,
    durationMins: 19,
    fareBreakdown: {
      baseFare: 12,
      distanceFare: 42,
      timeFare: 19,
      waitingCharge: 5,
      surgeAmount: 7,
      passDiscount: 0,
    },
    pin: '7742',
    otpStatus: 'Verified',
    paymentMode: 'UPI',
    status: 'Completed',
    passApplied: false,
    disputeStatus: 'Open',
    disputeReason: 'Customer reported helmet unavailable during trip',
    dateBucket: 'Today',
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
    distanceKm: 8.8,
    durationMins: 26,
    fareBreakdown: {
      baseFare: 60,
      distanceFare: 110,
      timeFare: 25,
      waitingCharge: 15,
      surgeAmount: 0,
      passDiscount: 0,
    },
    pin: '1194',
    otpStatus: 'Expired',
    paymentMode: 'Cash',
    status: 'Cancelled',
    passApplied: false,
    disputeStatus: 'Resolved',
    disputeReason: 'Promo FREERIDE adjustment credited (SAF-102)',
    dateBucket: 'Yesterday',
    createdAt: 'Yesterday',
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
    assignedTo: 'Kiran Varma (Ops Admin)',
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
    assignedTo: 'Meera Reddy (Support Agent)',
    status: 'Investigating',
    createdAt: '42 mins ago',
  },
  {
    id: 'SAF-102',
    severity: 'Medium',
    category: 'Fare mismatch & Substitute Alert',
    reporterName: 'Rahul Sharma',
    reporterRole: 'Captain',
    rideId: 'UR-9039',
    description: 'Substitute pass pickup pin mismatch reported before reassignment.',
    assignedTo: 'Arjun Malhotra',
    resolutionNote: 'Resolved after verifying OTP audit trail & crediting ₹20 adjustment.',
    status: 'Resolved',
    createdAt: '3 hrs ago',
  },
];

const INITIAL_PASS_PLANS: PassPlanConfig[] = [
  {
    id: 'plan-1',
    name: 'Weekly Basic',
    duration: 'Weekly',
    passType: 'Route Pass',
    ridePreference: 'Self Ride',
    vehicleType: 'Auto',
    price: 399,
    validityDays: 7,
    kmLimit: null,
    ridesLimit: 14,
    maxDistancePerRideKm: 12,
    dailyRideCap: 2,
    zone: 'Hyderabad',
    maxPassengers: 1,
    fuelTypes: ['Petrol', 'Electric'],
    active: true,
  },
  {
    id: 'plan-2',
    name: 'Monthly Pro',
    duration: 'Monthly',
    passType: 'Route Pass',
    ridePreference: 'Self Ride',
    vehicleType: 'Auto',
    price: 1299,
    validityDays: 30,
    kmLimit: null,
    ridesLimit: 60,
    maxDistancePerRideKm: 15,
    dailyRideCap: 2,
    zone: 'Hyderabad',
    maxPassengers: 1,
    fuelTypes: ['Petrol', 'Electric'],
    active: true,
  },
  {
    id: 'plan-3',
    name: 'Distance 100',
    duration: 'Monthly',
    passType: 'Distance Pass',
    ridePreference: 'Shared Ride',
    vehicleType: 'Bike',
    price: 799,
    validityDays: 60,
    kmLimit: 100,
    ridesLimit: 40,
    maxDistancePerRideKm: 18,
    dailyRideCap: 4,
    zone: 'Hyderabad',
    maxPassengers: 1,
    fuelTypes: ['Petrol', 'Electric'],
    active: true,
  },
  {
    id: 'plan-4',
    name: 'Distance 250',
    duration: 'Monthly',
    passType: 'Distance Pass',
    ridePreference: 'Shared Ride',
    vehicleType: 'Car',
    price: 1799,
    validityDays: 90,
    kmLimit: 250,
    ridesLimit: 80,
    maxDistancePerRideKm: 25,
    dailyRideCap: 4,
    zone: 'All Cities',
    maxPassengers: 4,
    fuelTypes: ['Petrol', 'Diesel', 'Electric'],
    active: false,
  },
];

const INITIAL_PASS_ROUTES: PassRouteConfig[] = [
  {
    id: 'R-01',
    pointA: 'Gachibowli',
    pointB: 'Hitech City',
    pointACoords: '17.4401°N, 78.3489°E',
    pointBCoords: '17.4435°N, 78.3772°E',
    radiusKm: 1.5,
    distanceKm: 6.2,
    city: 'Hyderabad',
    linkedPlanIds: ['plan-1', 'plan-2'],
    active: true,
  },
  {
    id: 'R-02',
    pointA: 'Kukatpally',
    pointB: 'Ameerpet',
    pointACoords: '17.4849°N, 78.4138°E',
    pointBCoords: '17.4375°N, 78.4483°E',
    radiusKm: 1.8,
    distanceKm: 9.5,
    city: 'Hyderabad',
    linkedPlanIds: ['plan-2', 'plan-3'],
    active: true,
  },
];

const INITIAL_ROUTE_PASSES: PurchasedRoutePass[] = [
  {
    id: 'RP-101',
    customerId: 'cust-1',
    customerName: 'T Prasanth',
    customerPhone: '+91 98765 43210',
    planName: 'Monthly Pro · Auto',
    planDuration: 'Monthly',
    vehicleType: 'Auto',
    routeId: 'R-01',
    routeCorridor: 'Gachibowli ↔ Hitech City',
    pickupLocation: 'Gachibowli Circle Gate 2',
    dropLocation: 'HITEC City, Cyber Towers',
    totalRides: 60,
    usedRides: 14,
    scheduledRides: 2,
    scheduleWindow: 'Morning + Evening',
    fixedDriverId: 'cap-1',
    fixedDriverName: 'G Lalith Sarwan',
    validFrom: '01 Dec 2026',
    validUntil: '31 Dec 2026',
    status: 'Active',
    price: 1299,
    city: 'Hyderabad',
  },
  {
    id: 'RP-094',
    customerId: 'cust-3',
    customerName: 'Vikram Nair',
    customerPhone: '+91 90001 22334',
    planName: 'Weekly Basic · Bike',
    planDuration: 'Weekly',
    vehicleType: 'Bike',
    routeId: 'R-02',
    routeCorridor: 'Kukatpally ↔ Ameerpet',
    pickupLocation: 'Kukatpally Metro Gate',
    dropLocation: 'Ameerpet Big Bazaar',
    totalRides: 14,
    usedRides: 14,
    scheduledRides: 0,
    scheduleWindow: 'Morning (08:30)',
    fixedDriverId: 'cap-2',
    fixedDriverName: 'Rahul Sharma',
    validFrom: '20 Nov 2026',
    validUntil: '27 Nov 2026',
    status: 'Expired',
    price: 399,
    city: 'Hyderabad',
  },
];

const INITIAL_DISTANCE_PASSES: PurchasedDistancePass[] = [
  {
    id: 'DP-201',
    customerId: 'cust-2',
    customerName: 'Ananya Rao',
    customerPhone: '+91 99120 77889',
    planName: 'Distance 100 · Bike',
    vehicleType: 'Bike',
    routeId: 'R-02',
    totalKm: 100,
    usedKm: 62,
    remainingKm: 38,
    allowOverrunTopUp: true,
    fixedDriverId: 'cap-2',
    fixedDriverName: 'Rahul Sharma',
    validFrom: '10 Dec 2026',
    validUntil: '09 Feb 2027',
    status: 'Active',
    price: 799,
    city: 'Hyderabad',
  },
  {
    id: 'DP-188',
    customerId: 'cust-1',
    customerName: 'T Prasanth',
    customerPhone: '+91 98765 43210',
    planName: 'Distance 100 · Car',
    vehicleType: 'Car',
    routeId: 'R-01',
    totalKm: 100,
    usedKm: 100,
    remainingKm: 0,
    allowOverrunTopUp: false,
    fixedDriverId: 'cap-1',
    fixedDriverName: 'G Lalith Sarwan',
    validFrom: '01 Nov 2026',
    validUntil: '30 Nov 2026',
    status: 'Exhausted',
    price: 799,
    city: 'Hyderabad',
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
    otpVerified: true,
    timestamp: '2 mins ago',
  },
  {
    id: 'PU-2',
    passId: 'DP-201',
    passType: 'Distance Pass',
    customerName: 'Ananya Rao',
    rideId: 'UR-9034',
    routeSummary: 'Kukatpally → Ameerpet Metro',
    kmUsed: 9.5,
    otpVerified: true,
    timestamp: 'Yesterday',
  },
];

const INITIAL_PASS_REQUESTS: PassRequestMonitorItem[] = [
  {
    id: 'PRQ-01',
    passId: 'RP-101',
    customerName: 'T Prasanth',
    routeId: 'R-01',
    corridor: 'Gachibowli ↔ Hitech City',
    scheduleSlot: 'Morning',
    scheduledTime: '08:30 AM',
    pickup: 'Gachibowli Circle Gate 2',
    drop: 'HITEC City, Cyber Towers',
    assignedCaptain: 'G Lalith Sarwan',
    reassignmentHistory: ['Initial fixed dispatch → G Lalith Sarwan'],
    ttlSecondsRemaining: 24,
    requestStatus: 'Awaiting Rider',
    rideOtp: '3628',
    otpStatus: 'Pending',
  },
  {
    id: 'PRQ-02',
    passId: 'DP-201',
    customerName: 'Ananya Rao',
    routeId: 'R-02',
    corridor: 'Kukatpally ↔ Ameerpet',
    scheduleSlot: 'Evening',
    scheduledTime: '06:30 PM',
    pickup: 'Kukatpally Metro Station',
    drop: 'Ameerpet X Roads',
    assignedCaptain: 'Rahul Sharma',
    reassignmentHistory: [
      '06:28 PM Fixed driver offline → Reassigned to Rahul Sharma',
    ],
    ttlSecondsRemaining: 0,
    requestStatus: 'Accepted',
    rideOtp: '8149',
    otpStatus: 'Verified',
  },
];

const INITIAL_SUBSTITUTE_EVENTS: SubstituteDriverEvent[] = [
  {
    id: 'SUB-01',
    date: '15 Dec',
    passId: 'RP-101',
    customerName: 'T Prasanth',
    routeId: 'R-01',
    fixedDriverName: 'G Lalith Sarwan',
    substituteDriverName: 'Rahul Sharma',
    accepted: 'Active',
    penaltyAmount: 50,
    penaltyApplied: true,
  },
  {
    id: 'SUB-02',
    date: '16 Dec',
    passId: 'DP-201',
    customerName: 'Ananya Rao',
    routeId: 'R-02',
    fixedDriverName: 'Suresh Kumar',
    substituteDriverName: 'G Lalith Sarwan',
    accepted: 'Pending',
    penaltyAmount: 50,
    penaltyApplied: false,
  },
];

const INITIAL_RATE_CARDS: RateCardConfig[] = [
  {
    vehicleType: 'Bike',
    zone: 'Hyderabad · Standard',
    baseFare: 15,
    perKmRate: 6,
    perMinRate: 1.5,
    waitingChargePerMin: 2,
    minFare: 25,
    surgeMultiplier: 1.0,
    peakWindow: '08:30–10:30, 18:00–21:00',
    passDiscountPct: 20,
  },
  {
    vehicleType: 'Bike Lite',
    zone: 'Visakhapatnam · Standard',
    baseFare: 12,
    perKmRate: 5,
    perMinRate: 1.2,
    waitingChargePerMin: 1.5,
    minFare: 20,
    surgeMultiplier: 1.0,
    peakWindow: '09:00–11:00',
    passDiscountPct: 20,
  },
  {
    vehicleType: 'Auto',
    zone: 'Hyderabad · HITEC Peak',
    baseFare: 25,
    perKmRate: 12,
    perMinRate: 2,
    waitingChargePerMin: 3,
    minFare: 40,
    surgeMultiplier: 1.15,
    peakWindow: '08:30–11:00, 17:30–20:30',
    passDiscountPct: 25,
  },
  {
    vehicleType: 'Car',
    zone: 'Hyderabad · Citywide',
    baseFare: 45,
    perKmRate: 16,
    perMinRate: 2.5,
    waitingChargePerMin: 4,
    minFare: 75,
    surgeMultiplier: 1.1,
    peakWindow: '08:00–10:30, 18:00–21:30',
    passDiscountPct: 20,
  },
  {
    vehicleType: 'Maxi Cab',
    zone: 'Hyderabad · Shared Corridor',
    baseFare: 60,
    perKmRate: 20,
    perMinRate: 3,
    waitingChargePerMin: 5,
    minFare: 100,
    surgeMultiplier: 1.2,
    peakWindow: '17:00–21:00',
    passDiscountPct: 18,
  },
  {
    vehicleType: 'Travels Van',
    zone: 'Inter-Zone Hub',
    baseFare: 90,
    perKmRate: 26,
    perMinRate: 3.5,
    waitingChargePerMin: 6,
    minFare: 150,
    surgeMultiplier: 1.0,
    peakWindow: 'Off-Peak Only',
    passDiscountPct: 15,
  },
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
    amount: 2430,
    passFixedEarnings: 980,
    penaltyDeduction: 50,
    tripsCount: 18,
    status: 'Pending',
    requestedAt: '10 mins ago',
  },
  {
    id: 'pay-202',
    captainName: 'Rahul Sharma',
    upiId: 'rahul.sharma@ybl',
    amount: 1960,
    passFixedEarnings: 640,
    penaltyDeduction: 0,
    tripsCount: 14,
    status: 'Pending',
    requestedAt: '35 mins ago',
  },
  {
    id: 'pay-203',
    captainName: 'Suresh Kumar',
    upiId: 'suresh.k@okhdfcbank',
    amount: 1120,
    passFixedEarnings: 320,
    penaltyDeduction: 0,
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
    status: 'Disputed',
    disputeNote: 'Reported duplicate UPI debit attempt',
    timestamp: '28 mins ago',
  },
  {
    id: 'TXN-500',
    kind: 'Route Pass Purchase',
    partyName: 'T Prasanth',
    referenceId: 'RP-101',
    amount: 1299,
    mode: 'UPI',
    status: 'Completed',
    timestamp: '01 Dec 2026',
  },
  {
    id: 'TXN-499',
    kind: 'Distance Pass Purchase',
    partyName: 'Ananya Rao',
    referenceId: 'DP-201',
    amount: 799,
    mode: 'Ultra Wallet',
    status: 'Completed',
    timestamp: '10 Dec 2026',
  },
  {
    id: 'TXN-498',
    kind: 'Penalty Deduction',
    partyName: 'G Lalith Sarwan',
    referenceId: 'SUB-01',
    amount: 50,
    mode: 'Ultra Wallet',
    status: 'Completed',
    refundReason: 'Fixed pass absence substitute penalty',
    timestamp: 'Today · 09:05',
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
  const [passRoutes, setPassRoutes] = useState<PassRouteConfig[]>(INITIAL_PASS_ROUTES);
  const [routePasses, setRoutePasses] = useState<PurchasedRoutePass[]>(INITIAL_ROUTE_PASSES);
  const [distancePasses, setDistancePasses] = useState<PurchasedDistancePass[]>(INITIAL_DISTANCE_PASSES);
  const [passUsageHistory, setPassUsageHistory] = useState<PassUsageRecord[]>(INITIAL_PASS_USAGE);
  const [passRequests, setPassRequests] = useState<PassRequestMonitorItem[]>(INITIAL_PASS_REQUESTS);
  const [substituteEvents, setSubstituteEvents] = useState<SubstituteDriverEvent[]>(
    INITIAL_SUBSTITUTE_EVENTS
  );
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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      void dashboardApiService
        .fetchSystemMonitoring(session.token)
        .then((items) => setServiceHealth(items))
        .catch(() => {
          setServiceHealth(buildHealthSnapshot());
        });
      return;
    }
    setServiceHealth(buildHealthSnapshot());
    pushAudit('Refreshed System Health Diagnostics', 'Platform Monitoring');
  };

  // Seed initial notifications only when running offline without backend API
  useEffect(() => {
    if (dashboardApiService.isBackendConfigured) {
      return;
    }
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
    const token = session?.token;

    const loadAllData = async () => {
      if (!dashboardApiService.isBackendConfigured) {
        try {
          const loaded = await dashboardApiService.fetchCaptains(undefined, INITIAL_CAPTAINS);
          if (!cancelled) setCaptains(loaded);
        } catch {
          // Offline fallback handled
        }
        return;
      }
      if (!token) return;

      const results = await Promise.allSettled([
        dashboardApiService.fetchCaptains(token, INITIAL_CAPTAINS),
        dashboardApiService.fetchCustomers(token),
        dashboardApiService.fetchRides(token),
        dashboardApiService.fetchSafetyTickets(token),
        dashboardApiService.fetchPassesSnapshot(token),
        dashboardApiService.fetchPaymentsAndPayouts(token),
        dashboardApiService.fetchFaresAndPromos(token),
        dashboardApiService.fetchSuperOverview(token),
      ]);
      if (cancelled) return;

      const [capRes, custRes, rideRes, safetyRes, passRes, payRes, fareRes, superRes] = results;
      if (capRes.status === 'fulfilled') setCaptains(capRes.value);
      if (custRes.status === 'fulfilled') setCustomers(custRes.value);
      if (rideRes.status === 'fulfilled') setRides(rideRes.value);
      if (safetyRes.status === 'fulfilled') setSafetyTickets(safetyRes.value);
      if (passRes.status === 'fulfilled') {
        setPassPlans(passRes.value.passPlans);
        setPassRoutes(passRes.value.passRoutes);
        setRoutePasses(passRes.value.routePasses);
        setDistancePasses(passRes.value.distancePasses);
        setPassUsageHistory(passRes.value.passUsageHistory);
        setPassRequests(passRes.value.passRequests);
        setSubstituteEvents(passRes.value.substituteEvents);
      }
      if (payRes.status === 'fulfilled') {
        setPayouts(payRes.value.payouts);
        setTransactions(payRes.value.transactions);
      }
      if (fareRes.status === 'fulfilled') {
        setRateCards(fareRes.value.rateCards);
        setPromos(fareRes.value.promos);
      }
      if (superRes.status === 'fulfilled') {
        setAdminUsers(superRes.value.adminUsers);
        setRoles(superRes.value.roles);
        setCities(superRes.value.cities);
        setCommissionRules(superRes.value.commissionRules);
        setSecurityEvents(superRes.value.securityEvents);
        setServiceHealth(superRes.value.serviceHealth);
        setGlobalPolicies(superRes.value.globalPolicies);
        setFeatureFlags(superRes.value.featureFlags);
        setAuditLogs(superRes.value.auditLogs);
      }
    };

    void loadAllData();

    const unsubscribe =
      dashboardApiService.isBackendConfigured && token
        ? dashboardApiService.subscribeRealtimeNotifications(
            () => {},
            token,
            (eventName) => {
              if (eventName === 'admin:driver_submitted') {
                void dashboardApiService.fetchCaptains(token).then((list) => {
                  if (!cancelled) setCaptains(list);
                });
              } else if (eventName === 'admin:ride_created') {
                void dashboardApiService.fetchRides(token).then((list) => {
                  if (!cancelled) setRides(list);
                });
              } else if (eventName === 'admin:sos_alert' || eventName === 'admin:support_ticket') {
                void dashboardApiService.fetchSafetyTickets(token).then((list) => {
                  if (!cancelled) setSafetyTickets(list);
                });
              }
            }
          )
        : () => {};

    return () => {
      cancelled = true;
      unsubscribe();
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

  const runSyncedAction = (
    actionLabel: string,
    route: string,
    task: () => Promise<void>
  ) => {
    void task().catch((err) => {
      notify({
        dedupeKey: `api-err-${actionLabel}-${Date.now()}`,
        category: 'system_alert',
        title: `${actionLabel} Failed`,
        message: err instanceof Error ? err.message : 'Backend request failed.',
        targetRoute: route,
        severity: 'critical',
      });
    });
  };

  const creditCustomerWallet = (customerId: string, amount: number) => {
    const cust = customers.find((c) => c.id === customerId);
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Credit Wallet', '/customers', async () => {
        const res = await dashboardApiService.creditCustomerWallet(
          customerId,
          amount,
          token,
          'Admin portal credit'
        );
        setCustomers((prev) => prev.map((c) => (c.id === customerId ? res.customer : c)));
        setTransactions((prev) => [res.transaction, ...prev]);
        notify({
          dedupeKey: `wallet-credit-${customerId}-${Date.now()}`,
          category: 'payment_update',
          title: 'Customer Wallet Credited',
          message: `Credited ₹${amount} to ${res.customer.name}'s Ultra Wallet.`,
          targetRoute: '/customers',
          targetEntityId: customerId,
          severity: 'success',
        });
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Customer Status', '/customers', async () => {
        const updated = await dashboardApiService.updateCustomerStatus(customerId, nextStatus, token);
        setCustomers((prev) => prev.map((c) => (c.id === customerId ? updated : c)));
      });
      return;
    }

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

  const updateCustomerStatus = (customerId: string, status: CustomerRecord['status']) => {
    const cust = customers.find((c) => c.id === customerId);
    if (!cust || cust.status === status) return;
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Customer Status', '/customers', async () => {
        const updated = await dashboardApiService.updateCustomerStatus(customerId, status, token);
        setCustomers((prev) => prev.map((c) => (c.id === customerId ? updated : c)));
        notify({
          dedupeKey: `customer-status-${customerId}-${status}-${Date.now()}`,
          category: 'customer_registration',
          title: `Customer Account ${status}`,
          message: `${updated.name} account status updated to ${status}.`,
          targetRoute: '/customers',
          targetEntityId: customerId,
          severity: status === 'Suspended' || status === 'Flagged' ? 'warning' : 'success',
        });
      });
      return;
    }

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        if (status === 'Suspended') {
          return {
            ...c,
            previousStatus: c.status === 'Suspended' ? c.previousStatus ?? 'Active' : c.status,
            status: 'Suspended',
          };
        }
        return {
          ...c,
          previousStatus: undefined,
          status,
        };
      })
    );
    pushAudit(`Changed customer status to ${status}`, cust.name);
    notify({
      dedupeKey: `customer-status-${customerId}-${status}-${Date.now()}`,
      category: 'customer_registration',
      title: `Customer Account ${status}`,
      message: `${cust.name} account status updated to ${status}.`,
      targetRoute: '/customers',
      targetEntityId: customerId,
      severity: status === 'Suspended' || status === 'Flagged' ? 'warning' : 'success',
    });
  };

  const assignCaptainToRide = (rideId: string, captainName: string, isReassignment = false) => {
    const matchedCap = captains.find((c) => c.name === captainName);
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Assign Captain', '/rides', async () => {
        const updated = await dashboardApiService.assignCaptainToRide(
          rideId,
          { captainId: matchedCap?.id, captainName, isReassignment },
          token
        );
        setRides((prev) => prev.map((r) => (r.id === rideId ? updated : r)));
        notify({
          dedupeKey: `ride-assign-${rideId}-${captainName}-${Date.now()}`,
          category: isReassignment ? 'rider_reassignment' : 'ride_booking',
          title: isReassignment ? `Rider Reassigned on ${rideId}` : `Rider Assigned on ${rideId}`,
          message: `${updated.captainName ?? captainName} assigned to ${updated.customerName}.`,
          targetRoute: '/rides',
          targetEntityId: rideId,
          severity: 'info',
        });
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Ride Status', '/rides', async () => {
        const updated = await dashboardApiService.updateRideStatus(rideId, status, token);
        setRides((prev) => prev.map((r) => (r.id === rideId ? updated : r)));
        notify({
          dedupeKey: `ride-status-${rideId}-${status}-${Date.now()}`,
          category:
            status === 'Completed'
              ? 'ride_completion'
              : status === 'Cancelled'
                ? 'ride_cancellation'
                : 'ride_booking',
          title: `Ride ${rideId} → ${updated.status}`,
          message: `${updated.customerName}'s ride marked ${updated.status}.`,
          targetRoute: '/rides',
          targetEntityId: rideId,
          severity: status === 'Completed' ? 'success' : status === 'Cancelled' ? 'warning' : 'info',
        });
      });
      return;
    }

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

  const resolveRideDispute = (
    rideId: string,
    disputeStatus: 'Open' | 'Resolved',
    reason?: string
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Resolve Ride Dispute', '/rides', async () => {
        const updated = await dashboardApiService.resolveRideDispute(
          rideId,
          disputeStatus,
          token,
          reason
        );
        setRides((prev) => prev.map((r) => (r.id === rideId ? updated : r)));
      });
      return;
    }

    const ride = rides.find((r) => r.id === rideId);
    setRides((prev) =>
      prev.map((r) =>
        r.id === rideId
          ? { ...r, disputeStatus, disputeReason: reason ?? r.disputeReason }
          : r
      )
    );
    if (ride) {
      pushAudit(`Marked ride dispute ${disputeStatus}`, `${ride.id} (${ride.customerName})`);
      notify({
        dedupeKey: `ride-dispute-${rideId}-${disputeStatus}-${Date.now()}`,
        category: 'system_alert',
        title: `Ride ${rideId} Dispute ${disputeStatus}`,
        message: reason || `Dispute status updated to ${disputeStatus}.`,
        targetRoute: '/rides',
        targetEntityId: rideId,
        severity: disputeStatus === 'Resolved' ? 'success' : 'warning',
      });
    }
  };

  const updateSafetyTicketStatus = (
    ticketId: string,
    status: SafetyTicket['status'],
    resolutionNote?: string
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Safety Ticket', '/safety', async () => {
        const updated = await dashboardApiService.updateSafetyTicketStatus(
          ticketId,
          status,
          token,
          resolutionNote
        );
        setSafetyTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      });
      return;
    }

    setSafetyTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status, resolutionNote: resolutionNote ?? t.resolutionNote }
          : t
      )
    );
    pushAudit(`Marked safety ticket ${status}`, ticketId);
    notify({
      dedupeKey: `safety-${ticketId}-${status}-${Date.now()}`,
      category: 'system_alert',
      title: `Safety Ticket ${ticketId} ${status}`,
      message: `Escalation ticket ${ticketId} marked as ${status}.`,
      targetRoute: '/safety',
      targetEntityId: ticketId,
      severity: status === 'Resolved' ? 'success' : 'warning',
    });
  };

  const assignSafetyTicket = (ticketId: string, assignee: string) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Assign Safety Ticket', '/safety', async () => {
        const updated = await dashboardApiService.assignSafetyTicket(ticketId, assignee, token);
        setSafetyTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      });
      return;
    }

    setSafetyTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              assignedTo: assignee,
              status: t.status === 'Open' ? 'Investigating' : t.status,
            }
          : t
      )
    );
    pushAudit(`Assigned support ticket to ${assignee}`, ticketId);
  };

  const createPassPlan = (plan: Omit<PassPlanConfig, 'id'>) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Create Pass Plan', '/passes', async () => {
        const created = await dashboardApiService.createPassPlan(plan, token);
        setPassPlans((prev) => [created, ...prev]);
      });
      return;
    }

    const newId = `plan-${Date.now()}`;
    setPassPlans((prev) => [{ id: newId, ...plan }, ...prev]);
    void dashboardApiService.mutatePassEndpoint('/admin/pass-plans/', 'POST', plan, session?.token);
    pushAudit(`Created ${plan.duration} ${plan.passType}`, `${plan.name} (₹${plan.price})`);
    notify({
      dedupeKey: `pass-create-${newId}`,
      category: plan.passType === 'Route Pass' ? 'route_pass' : 'distance_pass',
      title: 'New Pass Plan Created',
      message: `${plan.name} (₹${plan.price} · ${plan.validityDays}d) added.`,
      targetRoute: '/passes',
      targetEntityId: newId,
      severity: 'success',
    });
  };

  const updatePassPlan = (
    planId: string,
    patch: Partial<
      Pick<
        PassPlanConfig,
        | 'name'
        | 'price'
        | 'validityDays'
        | 'kmLimit'
        | 'ridesLimit'
        | 'maxDistancePerRideKm'
        | 'dailyRideCap'
        | 'active'
      >
    >
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Pass Plan', '/passes', async () => {
        const updated = await dashboardApiService.updatePassPlan(planId, patch, token);
        setPassPlans((prev) => prev.map((p) => (p.id === planId ? updated : p)));
      });
      return;
    }

    const plan = passPlans.find((p) => p.id === planId);
    setPassPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, ...patch } : p))
    );
    void dashboardApiService.mutatePassEndpoint(
      `/admin/pass-plans/${planId}/`,
      'PATCH',
      patch as Record<string, unknown>,
      session?.token
    );
    if (plan) {
      pushAudit(
        `Updated ${plan.name}`,
        `${plan.vehicleType} (${plan.ridePreference})`
      );
      notify({
        dedupeKey: `pass-plan-${planId}-${Date.now()}`,
        category: plan.passType === 'Route Pass' ? 'route_pass' : 'distance_pass',
        title: `${plan.passType} Plan Updated`,
        message: `${plan.name} configuration updated.`,
        targetRoute: '/passes',
        targetEntityId: planId,
        severity: 'info',
      });
    }
  };

  const addPassRoute = (route: Omit<PassRouteConfig, 'id'>) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Add Pass Route', '/passes', async () => {
        const created = await dashboardApiService.createPassRoute(route, token);
        setPassRoutes((prev) => [created, ...prev]);
      });
      return;
    }

    const nextNum = passRoutes.length + 1;
    const newId = `R-${String(nextNum).padStart(2, '0')}`;
    setPassRoutes((prev) => [{ id: newId, ...route }, ...prev]);
    void dashboardApiService.mutatePassEndpoint(
      '/admin/pass-routes/',
      'POST',
      route as Record<string, unknown>,
      session?.token
    );
    pushAudit(`Added Pass Route ${newId}`, `${route.pointA} ↔ ${route.pointB} (${route.distanceKm} km)`);
    notify({
      dedupeKey: `route-add-${newId}`,
      category: 'route_pass',
      title: `Pass Route ${newId} Added`,
      message: `${route.pointA} ↔ ${route.pointB} (${route.distanceKm} km) enabled in ${route.city}.`,
      targetRoute: '/passes',
      targetEntityId: newId,
      severity: 'success',
    });
  };

  const togglePassRoute = (routeId: string) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Toggle Pass Route', '/passes', async () => {
        const updated = await dashboardApiService.togglePassRoute(routeId, token);
        setPassRoutes((prev) => prev.map((r) => (r.id === routeId ? updated : r)));
      });
      return;
    }

    const route = passRoutes.find((r) => r.id === routeId);
    setPassRoutes((prev) =>
      prev.map((r) => (r.id === routeId ? { ...r, active: !r.active } : r))
    );
    if (route) {
      pushAudit(route.active ? 'Paused pass route' : 'Activated pass route', `${route.id} (${route.pointA} ↔ ${route.pointB})`);
    }
  };

  const syncPassesSnapshot = async (token: string) => {
    const snap = await dashboardApiService.fetchPassesSnapshot(token);
    setPassPlans(snap.passPlans);
    setPassRoutes(snap.passRoutes);
    setRoutePasses(snap.routePasses);
    setDistancePasses(snap.distancePasses);
    setPassUsageHistory(snap.passUsageHistory);
    setPassRequests(snap.passRequests);
    setSubstituteEvents(snap.substituteEvents);
  };

  const extendPassValidity = (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    extraDays: number
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Extend Pass', '/passes', async () => {
        await dashboardApiService.extendPassValidity(passId, extraDays, token);
        await syncPassesSnapshot(token);
      });
      return;
    }

    void dashboardApiService.mutatePassEndpoint(
      `/admin/pass-subscribers/${passId}/extend/`,
      'POST',
      { extraDays },
      session?.token
    );
    if (passType === 'Route Pass') {
      setRoutePasses((prev) =>
        prev.map((p) =>
          p.id === passId
            ? {
                ...p,
                validUntil: `${p.validUntil} (+${extraDays}d)`,
                status: p.status === 'Expired' ? 'Active' : p.status,
              }
            : p
        )
      );
    } else {
      setDistancePasses((prev) =>
        prev.map((p) =>
          p.id === passId
            ? {
                ...p,
                validUntil: `${p.validUntil} (+${extraDays}d)`,
                status: p.status === 'Expired' ? 'Active' : p.status,
              }
            : p
        )
      );
    }
    pushAudit(`Extended pass validity by ${extraDays} days`, passId);
    notify({
      dedupeKey: `pass-extend-${passId}-${Date.now()}`,
      category: passType === 'Route Pass' ? 'route_pass' : 'distance_pass',
      title: `Pass ${passId} Extended`,
      message: `Validity extended by ${extraDays} days.`,
      targetRoute: '/passes',
      targetEntityId: passId,
      severity: 'success',
    });
  };

  const addBonusPassAllowance = (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    bonusAmount: number
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Add Pass Bonus', '/passes', async () => {
        await dashboardApiService.addBonusPassAllowance(passId, bonusAmount, token);
        await syncPassesSnapshot(token);
      });
      return;
    }

    if (passType === 'Route Pass') {
      setRoutePasses((prev) =>
        prev.map((p) =>
          p.id === passId
            ? {
                ...p,
                totalRides: p.totalRides + bonusAmount,
                status: p.status === 'Exhausted' ? 'Active' : p.status,
              }
            : p
        )
      );
    } else {
      setDistancePasses((prev) =>
        prev.map((p) =>
          p.id === passId
            ? {
                ...p,
                totalKm: p.totalKm + bonusAmount,
                remainingKm: p.remainingKm + bonusAmount,
                status: p.status === 'Exhausted' ? 'Active' : p.status,
              }
            : p
        )
      );
    }
    pushAudit(
      `Added bonus ${bonusAmount} ${passType === 'Route Pass' ? 'rides' : 'km'}`,
      passId
    );
  };

  const cancelAndRefundPass = (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    mode: 'full' | 'pro-rata'
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Refund Pass', '/passes', async () => {
        await dashboardApiService.refundPass(passId, mode, token);
        await syncPassesSnapshot(token);
        const pay = await dashboardApiService.fetchPaymentsAndPayouts(token);
        setPayouts(pay.payouts);
        setTransactions(pay.transactions);
      });
      return;
    }

    void dashboardApiService.mutatePassEndpoint(
      `/admin/pass-subscribers/${passId}/refund/`,
      'POST',
      { mode },
      session?.token
    );
    let partyName = 'Customer';
    let refundAmt = 0;

    if (passType === 'Route Pass') {
      const target = routePasses.find((p) => p.id === passId);
      if (target) {
        partyName = target.customerName;
        const unusedRatio = Math.max(0, (target.totalRides - target.usedRides) / Math.max(target.totalRides, 1));
        refundAmt = mode === 'full' ? target.price : Math.round(target.price * unusedRatio);
        setRoutePasses((prev) =>
          prev.map((p) => (p.id === passId ? { ...p, status: 'Refunded', refundAmount: refundAmt } : p))
        );
      }
    } else {
      const target = distancePasses.find((p) => p.id === passId);
      if (target) {
        partyName = target.customerName;
        const unusedRatio = Math.max(0, target.remainingKm / Math.max(target.totalKm, 1));
        refundAmt = mode === 'full' ? target.price : Math.round(target.price * unusedRatio);
        setDistancePasses((prev) =>
          prev.map((p) => (p.id === passId ? { ...p, status: 'Refunded', refundAmount: refundAmt } : p))
        );
      }
    }

    setTransactions((prev) => [
      {
        id: `TXN-${Date.now()}`,
        kind: 'Refund',
        partyName,
        referenceId: passId,
        amount: refundAmt,
        mode: 'Ultra Wallet',
        status: 'Refunded',
        refundReason: `${passType} ${mode} refund issued`,
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    pushAudit(`Issued ${mode} pass refund (₹${refundAmt})`, `${passId} · ${partyName}`);
    notify({
      dedupeKey: `pass-refund-${passId}-${Date.now()}`,
      category: passType === 'Route Pass' ? 'route_pass' : 'distance_pass',
      title: `Pass ${passId} Refunded`,
      message: `${mode.toUpperCase()} refund of ₹${refundAmt} processed for ${partyName}.`,
      targetRoute: '/passes',
      targetEntityId: passId,
      severity: 'warning',
    });
  };

  const assignFixedDriverToPass = (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    captainId: string,
    captainName: string
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Assign Pass Captain', '/passes', async () => {
        await dashboardApiService.assignFixedDriverToPass(passId, { captainId, captainName }, token);
        await syncPassesSnapshot(token);
      });
      return;
    }

    if (passType === 'Route Pass') {
      setRoutePasses((prev) =>
        prev.map((p) =>
          p.id === passId ? { ...p, fixedDriverId: captainId, fixedDriverName: captainName } : p
        )
      );
    } else {
      setDistancePasses((prev) =>
        prev.map((p) =>
          p.id === passId ? { ...p, fixedDriverId: captainId, fixedDriverName: captainName } : p
        )
      );
    }
    pushAudit(`Assigned fixed driver ${captainName}`, `Pass ${passId}`);
    notify({
      dedupeKey: `fixed-driver-${passId}-${captainId}`,
      category: passType === 'Route Pass' ? 'route_pass' : 'distance_pass',
      title: `Fixed Driver Updated (${passId})`,
      message: `${captainName} assigned as dedicated pass captain.`,
      targetRoute: '/passes',
      targetEntityId: passId,
      severity: 'info',
    });
  };

  const updateRoutePassSchedule = (
    passId: string,
    patch: Pick<PurchasedRoutePass, 'scheduleWindow' | 'pickupLocation' | 'dropLocation'>
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Pass Schedule', '/passes', async () => {
        await dashboardApiService.updateRoutePassSchedule(passId, patch, token);
        await syncPassesSnapshot(token);
      });
      return;
    }

    setRoutePasses((prev) =>
      prev.map((p) => (p.id === passId ? { ...p, ...patch } : p))
    );
    pushAudit(`Updated pass schedule & stops (${patch.scheduleWindow})`, passId);
  };

  const toggleDistanceOverrunPolicy = (passId: string) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Toggle Overrun Policy', '/passes', async () => {
        await dashboardApiService.toggleDistanceOverrunPolicy(passId, token);
        await syncPassesSnapshot(token);
      });
      return;
    }

    setDistancePasses((prev) =>
      prev.map((p) =>
        p.id === passId ? { ...p, allowOverrunTopUp: !p.allowOverrunTopUp } : p
      )
    );
    pushAudit('Toggled distance overrun top-up rule', passId);
  };

  const assignSubstituteForEvent = (
    eventId: string,
    substituteName: string,
    penaltyAmount: number
  ) => {
    const evt = substituteEvents.find((e) => e.id === eventId);
    setSubstituteEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              substituteDriverName: substituteName,
              penaltyAmount,
              penaltyApplied: penaltyAmount > 0,
              accepted: 'Active',
            }
          : e
      )
    );
    if (evt && penaltyAmount > 0) {
      setTransactions((prev) => [
        {
          id: `TXN-${Date.now()}`,
          kind: 'Penalty Deduction',
          partyName: evt.fixedDriverName,
          referenceId: evt.id,
          amount: penaltyAmount,
          mode: 'Ultra Wallet',
          status: 'Completed',
          refundReason: `Substitute dispatched (${substituteName}) on ${evt.passId}`,
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      pushAudit(
        `Assigned substitute ${substituteName} (₹${penaltyAmount} fixed driver penalty)`,
        evt.passId
      );
      notify({
        dedupeKey: `sub-${eventId}-${substituteName}-${Date.now()}`,
        category: 'rider_reassignment',
        title: `Substitute Assigned on ${evt.passId}`,
        message: `${substituteName} replacing ${evt.fixedDriverName}. Penalty ₹${penaltyAmount} logged.`,
        targetRoute: '/passes',
        targetEntityId: evt.passId,
        severity: 'warning',
      });
    }
  };

  const updatePassRequestStatus = (
    requestId: string,
    action: 'accept' | 'reassign' | 'expire' | 'verify_otp',
    riderName?: string
  ) => {
    setPassRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        if (action === 'accept') {
          return { ...req, requestStatus: 'Accepted', ttlSecondsRemaining: 0 };
        }
        if (action === 'expire') {
          return {
            ...req,
            requestStatus: 'Expired',
            ttlSecondsRemaining: 0,
            reassignmentHistory: [
              `30s window expired · re-queuing ${req.scheduleSlot} dispatch`,
              ...req.reassignmentHistory,
            ],
          };
        }
        if (action === 'verify_otp') {
          return { ...req, otpStatus: 'Verified' };
        }
        const nextCaptain = riderName || 'Rahul Sharma';
        return {
          ...req,
          assignedCaptain: nextCaptain,
          requestStatus: 'Reassigned',
          ttlSecondsRemaining: 30,
          reassignmentHistory: [
            `Reassigned to ${nextCaptain} (30s countdown reset)`,
            ...req.reassignmentHistory,
          ],
        };
      })
    );
    pushAudit(`Pass request ${action}`, requestId);
  };

  const recordDriverPenalty = (captainName: string, amount: number, reason: string) => {
    if (amount <= 0) return;
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      const cap = captains.find((c) => c.name === captainName);
      runSyncedAction('Record Penalty', '/payments', async () => {
        const res = await dashboardApiService.recordDriverPenalty(
          { driverId: cap?.id, captainName, amount, reason },
          token
        );
        setTransactions((prev) => [res.transaction, ...prev]);
      });
      return;
    }

    setTransactions((prev) => [
      {
        id: `TXN-${Date.now()}`,
        kind: 'Penalty Deduction',
        partyName: captainName,
        referenceId: `PEN-${Date.now().toString().slice(-4)}`,
        amount,
        mode: 'Ultra Wallet',
        status: 'Completed',
        refundReason: reason,
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    pushAudit(`Recorded ₹${amount} penalty deduction`, `${captainName} (${reason})`);
  };

  const resolvePaymentDispute = (txnId: string, note: string) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      const txn = transactions.find((t) => t.id === txnId);
      runSyncedAction('Resolve Dispute', '/payments', async () => {
        await dashboardApiService.resolvePaymentDispute(
          { transactionId: txnId, amount: txn?.amount, note },
          token
        );
        const pay = await dashboardApiService.fetchPaymentsAndPayouts(token);
        setPayouts(pay.payouts);
        setTransactions(pay.transactions);
      });
      return;
    }

    setTransactions((prev) =>
      prev.map((t) =>
        t.id === txnId
          ? { ...t, status: 'Refunded', disputeNote: note, refundReason: note }
          : t
      )
    );
    pushAudit('Resolved payment dispute with refund', txnId);
  };

  const updateRateCard = (
    vehicleType: VehicleCategory,
    patch: Partial<Omit<RateCardConfig, 'vehicleType'>>
  ) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Rate Card', '/fares', async () => {
        const updated = await dashboardApiService.updateRateCard(vehicleType, patch, token);
        setRateCards((prev) =>
          prev.map((r) => (r.vehicleType === vehicleType ? updated : r))
        );
      });
      return;
    }

    setRateCards((prev) =>
      prev.map((r) => (r.vehicleType === vehicleType ? { ...r, ...patch } : r))
    );
    pushAudit('Updated rate card', vehicleType);
  };

  const togglePromo = (promoId: string) => {
    const promo = promos.find((p) => p.id === promoId);
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Toggle Promo', '/fares', async () => {
        const updated = await dashboardApiService.togglePromo(promo?.code ?? promoId, token);
        setPromos((prev) => prev.map((p) => (p.id === promoId ? updated : p)));
      });
      return;
    }

    setPromos((prev) =>
      prev.map((p) => (p.id === promoId ? { ...p, active: !p.active } : p))
    );
    if (promo) {
      pushAudit(promo.active ? 'Paused promo code' : 'Activated promo code', promo.code);
    }
  };

  const addPromo = (code: string, discountAmount: number, minFare: number) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Create Promo', '/fares', async () => {
        const created = await dashboardApiService.addPromo(
          { code, discountAmount, minFare },
          token
        );
        setPromos((prev) => [created, ...prev]);
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Payout', '/payments', async () => {
        await dashboardApiService.updatePayoutStatus(payoutId, status, token);
        const pay = await dashboardApiService.fetchPaymentsAndPayouts(token);
        setPayouts(pay.payouts);
        setTransactions(pay.transactions);
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Create Admin', '/super/admins', async () => {
        const created = await dashboardApiService.createAdminUser(user, token);
        setAdminUsers((prev) => [created, ...prev]);
        const ov = await dashboardApiService.fetchSuperOverview(token);
        setSecurityEvents(ov.securityEvents);
        setAuditLogs(ov.auditLogs);
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Admin', '/super/admins', async () => {
        const updated = await dashboardApiService.updateAdminUser(adminId, patch, token);
        setAdminUsers((prev) => prev.map((a) => (a.id === adminId ? updated : a)));
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Toggle Admin Status', '/super/admins', async () => {
        const updated = await dashboardApiService.toggleAdminUserStatus(adminId, token);
        setAdminUsers((prev) => prev.map((a) => (a.id === adminId ? updated : a)));
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Create Role', '/super/roles', async () => {
        const created = await dashboardApiService.createRoleDefinition(role, token);
        setRoles((prev) => [created, ...prev]);
      });
      return;
    }

    setRoles((prev) => [{ id: `role-${Date.now()}`, ...role }, ...prev]);
    pushAudit(`Created RBAC role definition`, role.displayName);
  };

  const updateRoleModules = (roleId: string, modules: string[]) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Role', '/super/roles', async () => {
        const updated = await dashboardApiService.updateRoleModules(roleId, modules, token);
        setRoles((prev) => prev.map((r) => (r.id === roleId ? updated : r)));
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Delete Role', '/super/roles', async () => {
        await dashboardApiService.deleteRoleDefinition(roleId, token);
        setRoles((prev) => prev.filter((r) => r.id !== roleId));
      });
      return;
    }

    const role = roles.find((r) => r.id === roleId);
    if (!role || !role.editable) return;
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    pushAudit(`Deleted role definition`, role.displayName);
  };

  const addCity = (city: Omit<CityConfig, 'id' | 'activeRidesCount'>) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Add City', '/super/cities', async () => {
        const created = await dashboardApiService.createCity(city, token);
        setCities((prev) => [created, ...prev]);
      });
      return;
    }

    const newCity: CityConfig = {
      id: `city-${Date.now()}`,
      activeRidesCount: 0,
      ...city,
    };
    setCities((prev) => [newCity, ...prev]);
    pushAudit(`Added operating city ${city.name}`, city.state);
  };

  const updateCity = (cityId: string, patch: Partial<Omit<CityConfig, 'id'>>) => {
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update City', '/super/cities', async () => {
        const updated = await dashboardApiService.updateCity(cityId, patch, token);
        setCities((prev) => prev.map((c) => (c.id === cityId ? updated : c)));
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Commission Rule', '/super/commission', async () => {
        const updated = await dashboardApiService.updateCommissionRule(ruleId, patch, token);
        setCommissionRules((prev) => prev.map((r) => (r.id === ruleId ? updated : r)));
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Create Commission Rule', '/super/commission', async () => {
        const created = await dashboardApiService.addCommissionRule(rule, token);
        setCommissionRules((prev) => [created, ...prev]);
      });
      return;
    }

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
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Policies', '/super/settings', async () => {
        const res = await dashboardApiService.updateGovernanceSettings({ globalPolicies: patch }, token);
        setGlobalPolicies(res.globalPolicies);
      });
      return;
    }

    setGlobalPolicies((prev) => ({ ...prev, ...patch }));
    pushAudit('Updated global platform policies', Object.keys(patch).join(', '));
  };

  const toggleFeatureFlag = (flag: keyof PlatformFeatureFlags) => {
    const nextVal = !featureFlags[flag];
    if (dashboardApiService.isBackendConfigured && session?.token) {
      const token = session.token;
      runSyncedAction('Update Feature Flag', '/super/settings', async () => {
        const res = await dashboardApiService.updateGovernanceSettings(
          { featureFlags: { [flag]: nextVal } },
          token
        );
        setFeatureFlags(res.featureFlags);
      });
      return;
    }

    setFeatureFlags((prev) => {
      const next = !prev[flag];
      pushAudit(`Toggled ${flag} to ${next ? 'ON' : 'OFF'}`, 'Platform Settings');
      notify({
        dedupeKey: `flag-${flag}-${next}`,
        category: 'system_alert',
        title: 'Platform Governance Updated',
        message: `${flag} switched ${next ? 'ON' : 'OFF'}.`,
        targetRoute: '/super/settings',
        severity: flag === 'maintenanceMode' && next ? 'critical' : 'info',
      });
      return { ...prev, [flag]: next };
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
        updateCustomerStatus,
        rides,
        assignCaptainToRide,
        updateRideStatus,
        resolveRideDispute,
        safetyTickets,
        updateSafetyTicketStatus,
        assignSafetyTicket,
        passPlans,
        createPassPlan,
        updatePassPlan,
        passRoutes,
        addPassRoute,
        togglePassRoute,
        routePasses,
        distancePasses,
        passUsageHistory,
        passRequests,
        substituteEvents,
        extendPassValidity,
        addBonusPassAllowance,
        cancelAndRefundPass,
        assignFixedDriverToPass,
        updateRoutePassSchedule,
        toggleDistanceOverrunPolicy,
        assignSubstituteForEvent,
        updatePassRequestStatus,
        rateCards,
        updateRateCard,
        promos,
        togglePromo,
        addPromo,
        payouts,
        updatePayoutStatus,
        recordDriverPenalty,
        transactions,
        resolvePaymentDispute,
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
