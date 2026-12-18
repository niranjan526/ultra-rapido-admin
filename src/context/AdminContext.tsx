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
  AdminUserAccount,
  AuditLogEntry,
  CaptainNonSuspendedStatus,
  CaptainRecord,
  CustomerRecord,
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
  SafetyTicket,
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
    zone: string;
    permissions: string[];
  }) => void;
  toggleAdminUserStatus: (adminId: string) => void;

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
    zone: 'Hyderabad',
    permissions: ['KYC', 'Rides', 'Safety', 'Support'],
    status: 'Active',
    lastActive: 'Online now',
  },
  {
    id: 'adm-2',
    name: 'Meera Reddy',
    email: 'meera.ops@ultrarapido.in',
    role: 'ADMIN',
    zone: 'Visakhapatnam',
    permissions: ['KYC', 'Rides'],
    status: 'Active',
    lastActive: '14 mins ago',
  },
  {
    id: 'adm-0',
    name: 'Arjun Malhotra',
    email: 'superadmin@ultrarapido.in',
    role: 'SUPER_ADMIN',
    zone: 'All Cities',
    permissions: ['All Permissions', 'Passes', 'Pricing', 'Finance', 'RBAC'],
    status: 'Active',
    lastActive: 'Online now',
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
  const [passUsageHistory] = useState<PassUsageRecord[]>(INITIAL_PASS_USAGE);
  const [passRequests, setPassRequests] = useState<PassRequestMonitorItem[]>(INITIAL_PASS_REQUESTS);
  const [substituteEvents, setSubstituteEvents] = useState<SubstituteDriverEvent[]>(
    INITIAL_SUBSTITUTE_EVENTS
  );
  const [rateCards, setRateCards] = useState<RateCardConfig[]>(INITIAL_RATE_CARDS);
  const [promos, setPromos] = useState<PromoCode[]>(INITIAL_PROMOS);
  const [payouts, setPayouts] = useState<PayoutRequest[]>(INITIAL_PAYOUTS);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(INITIAL_TRANSACTIONS);
  const [adminUsers, setAdminUsers] = useState<AdminUserAccount[]>(INITIAL_ADMINS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT);
  const [featureFlags, setFeatureFlags] = useState<PlatformFeatureFlags>({
    distancePassEnabled: true,
    sharedRidePassEnabled: true,
    instantUpiPayouts: true,
    helmetMandatoryCheck: true,
    sosAutoEscalation: true,
    maintenanceMode: false,
  });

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

  const updateCustomerStatus = (customerId: string, status: CustomerRecord['status']) => {
    const cust = customers.find((c) => c.id === customerId);
    if (!cust || cust.status === status) return;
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

  const resolveRideDispute = (
    rideId: string,
    disputeStatus: 'Open' | 'Resolved',
    reason?: string
  ) => {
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
    const route = passRoutes.find((r) => r.id === routeId);
    setPassRoutes((prev) =>
      prev.map((r) => (r.id === routeId ? { ...r, active: !r.active } : r))
    );
    if (route) {
      pushAudit(route.active ? 'Paused pass route' : 'Activated pass route', `${route.id} (${route.pointA} ↔ ${route.pointB})`);
    }
  };

  const extendPassValidity = (
    passId: string,
    passType: 'Route Pass' | 'Distance Pass',
    extraDays: number
  ) => {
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
    setRoutePasses((prev) =>
      prev.map((p) => (p.id === passId ? { ...p, ...patch } : p))
    );
    pushAudit(`Updated pass schedule & stops (${patch.scheduleWindow})`, passId);
  };

  const toggleDistanceOverrunPolicy = (passId: string) => {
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
    zone: string;
    permissions: string[];
  }) => {
    setAdminUsers((prev) => [
      {
        id: `adm-${Date.now()}`,
        ...user,
        status: 'Active',
        lastActive: 'Invited just now',
      },
      ...prev,
    ]);
    pushAudit(`Created ${user.role} account`, `${user.name} (${user.zone})`);
    notify({
      dedupeKey: `admin-create-${user.email}`,
      category: 'system_alert',
      title: 'Operator Account Provisioned',
      message: `${user.name} added as ${user.role} for ${user.zone}.`,
      targetRoute: '/super/admins',
      severity: 'info',
    });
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
      pushAudit(
        target.status === 'Active' ? 'Suspended admin' : 'Reactivated admin',
        target.name
      );
    }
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
        toggleAdminUserStatus,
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
