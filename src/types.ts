export type Service = { id: string; name: string; minutes: number; price: number };
export type BookingStatus = 'booked' | 'done' | 'noshow';
export type Booking = {
  id: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  start: number; // minutes since midnight
  customer: string;
  phone: string;
  note?: string;
  status: BookingStatus;
  createdAt: number;
};
export type Settings = {
  shop: string;
  category: string;
  openMin: number;
  closeMin: number;
  workingDays: boolean[]; // Sun..Sat
};
export type Data = { onboarded: boolean; services: Service[]; bookings: Booking[]; settings: Settings };
