export type UserRole = 'CUSTOMER' | 'DRIVER' | 'ADMIN';
export type TruckType = 'STANDARD' | 'TANDEM' | 'SEMI' | 'SUPER_DUMP';
export type MaterialType =
  | 'SAND' | 'GRAVEL' | 'CRUSHED_STONE' | 'TOPSOIL'
  | 'FILL_DIRT' | 'ASPHALT' | 'CONCRETE_DEBRIS'
  | 'DEMOLITION_DEBRIS' | 'COAL' | 'MULCH' | 'OTHER';
export type QuantityUnit = 'TONS' | 'CUBIC_METERS' | 'LOADS';
export type PricingModel = 'FIXED' | 'BIDDING';
export type OrderStatus =
  | 'PENDING' | 'BIDDING' | 'MATCHED' | 'EN_ROUTE_PICKUP'
  | 'AT_PICKUP' | 'IN_TRANSIT' | 'DELIVERED' | 'CONFIRMED'
  | 'CANCELLED' | 'DISPUTED';
export type BidStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';

export interface User {
  id: string;
  email: string;
  phone?: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  plan: string;
  createdAt: string;
  driverProfile?: DriverProfile;
}

export interface DriverProfile {
  id: string;
  userId: string;
  truckType: TruckType;
  capacityTons: number;
  capacityCubicM?: number;
  plateNumber?: string;
  vehicleYear?: number;
  vehicleModel?: string;
  licenseNumber?: string;
  isVerified: boolean;
  isOnline: boolean;
  currentLat?: number;
  currentLng?: number;
  serviceRadiusKm: number;
  rating: number;
  totalRatings: number;
  totalTrips: number;
  totalEarningsUsd: number;
}

export interface Order {
  id: string;
  customerId: string;
  customer?: Partial<User>;
  driverId?: string;
  driver?: Partial<DriverProfile> & { user?: Partial<User> };
  materialType: MaterialType;
  quantity: number;
  unit: QuantityUnit;
  materialNotes?: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropoffAddress: string;
  dropoffLat: number;
  dropoffLng: number;
  estimatedDistanceKm?: number;
  pricingModel: PricingModel;
  budgetAmount?: number;
  acceptedPrice?: number;
  status: OrderStatus;
  scheduledFor?: string;
  isMultiTrip: boolean;
  tripCount: number;
  deliveryPhotoUrl?: string;
  deliveryNotes?: string;
  deliveredAt?: string;
  matchedAt?: string;
  surgeMultiplier: number;
  createdAt: string;
  updatedAt: string;
  bids?: Bid[];
  _count?: { bids: number };
}

export interface Bid {
  id: string;
  orderId: string;
  driverId: string;
  driver?: Partial<User> & { driverProfile?: Partial<DriverProfile> };
  amount: number;
  etaMinutes?: number;
  note?: string;
  status: BidStatus;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  data?: any;
  isRead: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  role: UserRole;
}

export interface PriceEstimate {
  estimatedPrice: number;
  distanceKm: number;
  breakdown: {
    distanceCost: number;
    loadCost: number;
    platformFee: number;
  };
}

// Label maps
export const MATERIAL_LABELS: Record<MaterialType, string> = {
  SAND: 'Sand',
  GRAVEL: 'Gravel',
  CRUSHED_STONE: 'Crushed Stone',
  TOPSOIL: 'Topsoil',
  FILL_DIRT: 'Fill Dirt',
  ASPHALT: 'Asphalt',
  CONCRETE_DEBRIS: 'Concrete Debris',
  DEMOLITION_DEBRIS: 'Demolition Debris',
  COAL: 'Coal',
  MULCH: 'Mulch',
  OTHER: 'Other',
};

export const TRUCK_LABELS: Record<TruckType, string> = {
  STANDARD: 'Standard (5–10 ton)',
  TANDEM: 'Tandem (12–16 ton)',
  SEMI: 'Semi (20–25 ton)',
  SUPER_DUMP: 'Super Dump (26+ ton)',
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  BIDDING: 'Awaiting Bids',
  MATCHED: 'Driver Matched',
  EN_ROUTE_PICKUP: 'En Route to Pickup',
  AT_PICKUP: 'At Pickup Site',
  IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Disputed',
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: 'badge-yellow',
  BIDDING: 'badge-blue',
  MATCHED: 'badge-blue',
  EN_ROUTE_PICKUP: 'badge-orange',
  AT_PICKUP: 'badge-orange',
  IN_TRANSIT: 'badge-orange',
  DELIVERED: 'badge-green',
  CONFIRMED: 'badge-green',
  CANCELLED: 'badge-red',
  DISPUTED: 'badge-red',
};
