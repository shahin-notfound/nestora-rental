// ============ User ============
export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  role: 'renter' | 'owner' | 'admin';
  is_active: boolean;
  email_verified?: boolean;
  phone_verified?: boolean;
  id_verified?: boolean;
  id_status?: 'none' | 'pending' | 'approved' | 'rejected';
  created_at: string;
}

// ============ Auth ============
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: 'renter' | 'owner';
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ============ Region ============
export interface Region {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

// ============ Location ============
export interface LocationItem {
  id: string;
  name: string;
  name_bn?: string;
  slug: string;
}

export interface PropertyLocation {
  area: string;
  upazila: string;
  district: string;
  division: string;
}

// ============ Property ============
export type PropertyType = 'apartment' | 'house' | 'villa' | 'studio' | 'commercial';

export interface Property {
  id: string;
  title: string;
  description?: string;
  price: number;
  address: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  area?: number;
  floor?: number;
  total_floors?: number;
  is_available: boolean;
  is_verified?: boolean;
  view_count?: number;
  /** 'confirmed' = tenancy running, 'completed' = tenancy finished, null = never rented. */
  rental_status?: 'confirmed' | 'completed' | null;
  // Preferences
  is_furnished?: boolean;
  family_friendly?: boolean;
  bachelor_friendly?: boolean;
  female_friendly?: boolean;
  pet_friendly?: boolean;
  // Amenities
  has_parking?: boolean;
  has_lift?: boolean;
  has_balcony?: boolean;
  has_generator?: boolean;
  has_internet?: boolean;
  has_gas?: boolean;
  has_security?: boolean;
  has_cctv?: boolean;
  has_ac?: boolean;
  has_geyser?: boolean;
  // Relations
  owner_id: string;
  owner_name?: string;
  owner_email?: string;
  owner_phone?: string;
  owner_avatar?: string;
  owner_verified?: boolean;
  region_id?: string;
  region_name?: string;
  area_id?: string;
  location?: PropertyLocation;
  review_count?: number;
  images: PropertyImage[];
  reviews?: Review[];
  created_at: string;
  updated_at: string;
}

export interface PropertyImage {
  id: string;
  property_id: string;
  image_url: string;
  is_primary: boolean;
  created_at: string;
}

export interface PropertyPayload {
  title: string;
  description?: string;
  price: number;
  address: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  area?: number;
  floor?: number;
  total_floors?: number;
  region_id?: string;
  area_id?: string;
  is_available?: boolean;
  // Preferences
  is_furnished?: boolean;
  family_friendly?: boolean;
  bachelor_friendly?: boolean;
  female_friendly?: boolean;
  pet_friendly?: boolean;
  // Amenities
  has_parking?: boolean;
  has_lift?: boolean;
  has_balcony?: boolean;
  has_generator?: boolean;
  has_internet?: boolean;
  has_gas?: boolean;
  has_security?: boolean;
  has_cctv?: boolean;
  has_ac?: boolean;
  has_geyser?: boolean;
}

// ============ Booking ============
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Booking {
  id: string;
  property_id: string;
  user_id: string;
  user_name?: string;
  user_phone?: string;
  property_title?: string;
  property_address?: string;
  start_date: string;
  end_date: string;
  status: BookingStatus;
  total_price: number;
  note?: string;
  cancellation_reason?: string;
  cancelled_by?: string;
  confirmed_at?: string;
  cancelled_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface BookingPayload {
  property_id: string;
  start_date: string;
  end_date: string;
  note?: string;
}

// ============ Rental (an active tenancy — a confirmed booking) ============
export interface Rental {
  id: string;
  status: BookingStatus;
  property_id: string;
  property_title: string;
  property_address: string;
  property_type: string;
  property_image: string | null;
  bedrooms: number;
  bathrooms: number;
  price_per_month: number;
  months: number;
  start_date: string;
  end_date: string;
  total_price: number;
  confirmed_at: string | null;
  owner_id: string;
  owner_name: string;
  owner_phone?: string | null;
  owner_avatar?: string | null;
  renter_id: string;
  renter_name: string;
  renter_phone?: string | null;
  renter_avatar?: string | null;
}

// ============ Visit ============
export type VisitStatus = 'pending' | 'accepted' | 'rescheduled' | 'cancelled' | 'completed';

export interface Visit {
  id: string;
  property_id: string;
  property_title: string;
  property_address?: string;
  user_id: string;
  user_name: string;
  user_phone?: string;
  proposed_date: string;
  status: VisitStatus;
  note?: string;
  owner_note?: string;
  rescheduled_date?: string;
  created_at: string;
}

export interface VisitPayload {
  property_id: string;
  proposed_date: string;
  note?: string;
}

// ============ Review ============
export interface Review {
  id: string;
  property_id: string;
  user_id: string;
  user_name?: string;
  rating: number;
  comment?: string;
  created_at: string;
}

// ============ Payment ============
export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'sslcommerz' | 'cash';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transaction_id?: string;
  paid_at?: string;
  refunded_at?: string;
  refund_reason?: string;
  invoice_number?: string;
  // Joined fields
  property_title?: string;
  user_name?: string;
  start_date?: string;
  end_date?: string;
  created_at: string;
}

export interface CreatePaymentPayload {
  booking_id: string;
  method: PaymentMethod;
  transaction_id?: string;
}

// ============ Activity Log ============
export interface ActivityLog {
  id: string;
  user_id: string;
  user_name?: string;
  action: 'add' | 'update' | 'delete';
  entity: string;
  description: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ============ API ============
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface PropertyFilters {
  page?: number;
  limit?: number;
  search?: string;
  region_id?: string;
  area_id?: string;
  division_id?: string;
  district_id?: string;
  upazila_id?: string;
  type?: string;
  owner_id?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  bathrooms?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular';
  // Boolean filters
  is_furnished?: string;
  family_friendly?: string;
  bachelor_friendly?: string;
  female_friendly?: string;
  pet_friendly?: string;
  has_parking?: string;
  has_lift?: string;
  has_balcony?: string;
  has_generator?: string;
  has_internet?: string;
  has_gas?: string;
  has_security?: string;
  has_cctv?: string;
  has_ac?: string;
  has_geyser?: string;
}
