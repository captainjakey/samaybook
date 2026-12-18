export type Service = { id: string; name: string; minutes: number; price: number };
export type Booking = {
  id: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  start: number; // minutes since midnight
  customer: string;
  phone: string;
  createdAt: number;
};
export type Settings = { openMin: number; closeMin: number; shop: string };
export type Data = { services: Service[]; bookings: Booking[]; settings: Settings };
