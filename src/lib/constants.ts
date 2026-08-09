export const PROPERTY_TYPES = ['apartment', 'house', 'villa', 'studio', 'commercial'] as const;

export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'] as const;

export const USER_ROLES = ['renter', 'owner', 'admin'] as const;

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  apartment: 'Apartment',
  house: 'House',
  villa: 'Villa',
  studio: 'Studio',
  commercial: 'Commercial',
};

export const BOOKING_STATUS_COLORS: Record<string, string> = {
  pending: 'border-transparent bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  confirmed: 'border-transparent bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  cancelled: 'border-transparent bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  completed: 'border-transparent bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
};

// A finished tenancy reads as error (red), matching the Properties listing
// badge; a running one is informational (blue).
export const RENTAL_STATUS_COLORS: Record<string, string> = {
  confirmed: 'border-transparent bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
  completed: 'border-transparent bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
};

export const VISIT_STATUS_COLORS: Record<string, string> = {
  pending: 'border-transparent bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  accepted: 'border-transparent bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  rescheduled: 'border-transparent bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400',
  cancelled: 'border-transparent bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  completed: 'border-transparent bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
};

export const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: 'border-transparent bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  completed: 'border-transparent bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  failed: 'border-transparent bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  refunded: 'border-transparent bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  sslcommerz: 'SSLCommerz',
  cash: 'Cash',
};

export const AMENITY_LABELS: Record<string, string> = {
  has_parking: 'Parking',
  has_lift: 'Lift',
  has_balcony: 'Balcony',
  has_generator: 'Generator',
  has_internet: 'Internet',
  has_gas: 'Gas',
  has_security: 'Security',
  has_cctv: 'CCTV',
  has_ac: 'AC',
  has_geyser: 'Geyser',
};

export const PREFERENCE_LABELS: Record<string, string> = {
  is_furnished: 'Furnished',
  family_friendly: 'Family Friendly',
  bachelor_friendly: 'Bachelor Friendly',
  female_friendly: 'Female Friendly',
  pet_friendly: 'Pet Friendly',
};

export const BEDROOM_OPTIONS = [
  { value: '', label: 'Any Beds' },
  { value: '1', label: '1+ Bed' },
  { value: '2', label: '2+ Beds' },
  { value: '3', label: '3+ Beds' },
  { value: '4', label: '4+ Beds' },
  { value: '5', label: '5+ Beds' },
];

export const BATHROOM_OPTIONS = [
  { value: '', label: 'Any Baths' },
  { value: '1', label: '1+ Bath' },
  { value: '2', label: '2+ Baths' },
  { value: '3', label: '3+ Baths' },
];

export const PRICE_RANGES = [
  { min: 0, max: 5000, label: 'Under ৳5,000' },
  { min: 5000, max: 10000, label: '৳5,000 - ৳10,000' },
  { min: 10000, max: 20000, label: '৳10,000 - ৳20,000' },
  { min: 20000, max: 35000, label: '৳20,000 - ৳35,000' },
  { min: 35000, max: 50000, label: '৳35,000 - ৳50,000' },
  { min: 50000, max: 100000, label: '৳50,000 - ৳100,000' },
  { min: 100000, max: 0, label: '৳100,000+' },
];
