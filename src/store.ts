import AsyncStorage from '@react-native-async-storage/async-storage';
import { Data } from './types';

const KEY = 'samaybook.v1';

export const defaultData: Data = {
  services: [
    { id: 's1', name: 'વાળ કાપવા', minutes: 30, price: 100 },
    { id: 's2', name: 'દાઢી', minutes: 15, price: 50 },
  ],
  bookings: [],
  settings: { openMin: 9 * 60, closeMin: 20 * 60, shop: 'મારી દુકાન' },
};

export async function load(): Promise<Data> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...defaultData, ...JSON.parse(raw) } : defaultData;
  } catch {
    return defaultData;
  }
}
export async function save(d: Data) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}
