import AsyncStorage from '@react-native-async-storage/async-storage';
import { Data } from './types';

const KEY = 'samaybook.v2';

export const emptyData: Data = {
  onboarded: false,
  services: [],
  bookings: [],
  settings: { shop: '', category: 'salon', openMin: 540, closeMin: 1080, workingDays: [true, true, true, true, true, true, true] },
};

export async function load(): Promise<Data> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...emptyData, ...JSON.parse(raw) } : emptyData;
  } catch {
    return emptyData;
  }
}
export async function save(d: Data) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}
