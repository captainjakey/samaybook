import { Booking, Service, Settings } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const fmtTime = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(mm)} ${h < 12 ? 'સવારે' : h < 16 ? 'બપોરે' : h < 19 ? 'સાંજે' : 'રાત્રે'}`;
};
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Free start times (minutes) for a service on a date. No overlaps with existing bookings. */
export function freeSlots(
  date: string,
  service: Service,
  bookings: Booking[],
  services: Service[],
  settings: Settings,
  nowMin?: number, // pass for today so past slots are hidden
): number[] {
  const step = Math.max(15, Math.min(service.minutes, 60));
  const busy = bookings
    .filter((b) => b.date === date)
    .map((b) => {
      const s = services.find((x) => x.id === b.serviceId);
      return [b.start, b.start + (s ? s.minutes : 30)] as const;
    });
  const out: number[] = [];
  for (let t = settings.openMin; t + service.minutes <= settings.closeMin; t += step) {
    if (nowMin !== undefined && t <= nowMin) continue;
    const end = t + service.minutes;
    if (busy.every(([bs, be]) => end <= bs || t >= be)) out.push(t);
  }
  return out;
}
