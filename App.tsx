import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Linking, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { defaultData, load, save } from './src/store';
import { dateKey, fmtTime, freeSlots } from './src/slots';
import { Booking, Data, Service } from './src/types';

const GREEN = '#0F766E';
const DAYS = ['રવિ', 'સોમ', 'મંગળ', 'બુધ', 'ગુરુ', 'શુક્ર', 'શનિ'];
const uid = () => Math.random().toString(36).slice(2, 10);
const confirm = (msg: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (window.confirm(msg)) ok(); return; }
  Alert.alert(msg, '', [{ text: 'ના' }, { text: 'હા', onPress: ok }]);
};

type Tab = 'book' | 'list' | 'services';

export default function App() {
  const [data, setData] = useState<Data>(defaultData);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('book');

  useEffect(() => { load().then((d) => { setData(d); setReady(true); }); }, []);
  const update = (d: Data) => { setData(d); save(d); };

  if (!ready) return <SafeAreaView style={s.root}><Text style={s.muted}>લોડ થાય છે…</Text></SafeAreaView>;

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.title}>SamayBook</Text>
        <Text style={s.sub}>{data.settings.shop}</Text>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        {tab === 'book' && <BookTab data={data} update={update} onDone={() => setTab('list')} />}
        {tab === 'list' && <ListTab data={data} update={update} />}
        {tab === 'services' && <ServicesTab data={data} update={update} />}
      </ScrollView>
      <View style={s.tabs}>
        {([['book', 'નવું બુકિંગ'], ['list', 'બુકિંગ યાદી'], ['services', 'સેવાઓ']] as [Tab, string][]).map(([k, label]) => (
          <TouchableOpacity key={k} style={[s.tab, tab === k && s.tabOn]} onPress={() => setTab(k)}>
            <Text style={[s.tabText, tab === k && s.tabTextOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

function BookTab({ data, update, onDone }: { data: Data; update: (d: Data) => void; onDone: () => void }) {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const [serviceId, setServiceId] = useState(data.services[0]?.id ?? '');
  const [date, setDate] = useState(dateKey(days[0]));
  const [start, setStart] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const service = data.services.find((x) => x.id === serviceId);
  const now = new Date();
  const nowMin = date === dateKey(now) ? now.getHours() * 60 + now.getMinutes() : undefined;
  const slots = service ? freeSlots(date, service, data.bookings, data.services, data.settings, nowMin) : [];

  if (!data.services.length) return <Text style={s.muted}>પહેલાં "સેવાઓ" માં એક સેવા ઉમેરો.</Text>;

  const submit = () => {
    if (!service || start === null) return Alert.alert('સમય પસંદ કરો');
    if (!name.trim()) return Alert.alert('ગ્રાહકનું નામ લખો');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) return Alert.alert('૧૦ આંકડાનો મોબાઇલ નંબર લખો');
    const b: Booking = { id: uid(), serviceId, date, start, customer: name.trim(), phone: digits.slice(-10), createdAt: Date.now() };
    update({ ...data, bookings: [...data.bookings, b] });
    setStart(null); setName(''); setPhone('');
    onDone();
  };

  return (
    <View>
      <Text style={s.h}>સેવા</Text>
      <View style={s.row}>
        {data.services.map((x) => (
          <Chip key={x.id} on={x.id === serviceId} label={`${x.name} · ₹${x.price}`} onPress={() => { setServiceId(x.id); setStart(null); }} />
        ))}
      </View>
      <Text style={s.h}>તારીખ</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {days.map((d) => (
          <Chip key={dateKey(d)} on={dateKey(d) === date} label={`${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`} onPress={() => { setDate(dateKey(d)); setStart(null); }} />
        ))}
      </ScrollView>
      <Text style={s.h}>ખાલી સમય</Text>
      {slots.length === 0 ? <Text style={s.muted}>આ દિવસે કોઈ સમય ખાલી નથી.</Text> : (
        <View style={s.row}>{slots.map((t) => <Chip key={t} on={t === start} label={fmtTime(t)} onPress={() => setStart(t)} />)}</View>
      )}
      <Text style={s.h}>ગ્રાહક</Text>
      <TextInput style={s.input} placeholder="નામ" value={name} onChangeText={setName} />
      <TextInput style={s.input} placeholder="મોબાઇલ નંબર" keyboardType="phone-pad" maxLength={13} value={phone} onChangeText={setPhone} />
      <TouchableOpacity style={s.btn} onPress={submit}><Text style={s.btnText}>બુકિંગ કરો</Text></TouchableOpacity>
    </View>
  );
}

function ListTab({ data, update }: { data: Data; update: (d: Data) => void }) {
  const today = dateKey(new Date());
  const upcoming = data.bookings.filter((b) => b.date >= today).sort((a, b) => (a.date + String(1000 + a.start)).localeCompare(b.date + String(1000 + b.start)));
  if (!upcoming.length) return <Text style={s.muted}>હજી કોઈ બુકિંગ નથી.</Text>;

  const whatsapp = (b: Booking, sv?: Service) => {
    const msg = `નમસ્તે ${b.customer}, ${data.settings.shop} માં તમારું બુકિંગ પાક્કું છે: ${sv?.name ?? ''}, ${b.date.split('-').reverse().join('/')} ના ${fmtTime(b.start)}. આભાર!`;
    Linking.openURL(`https://wa.me/91${b.phone}?text=${encodeURIComponent(msg)}`);
  };

  return (
    <View>
      {upcoming.map((b) => {
        const sv = data.services.find((x) => x.id === b.serviceId);
        return (
          <View key={b.id} style={s.card}>
            <Text style={s.cardTitle}>{b.date.split('-').reverse().join('/')} · {fmtTime(b.start)}</Text>
            <Text>{b.customer} · {b.phone}</Text>
            <Text style={s.muted}>{sv ? `${sv.name} · ₹${sv.price}` : 'સેવા કાઢી નખાઈ છે'}</Text>
            <View style={s.row}>
              <TouchableOpacity style={s.small} onPress={() => whatsapp(b, sv)}><Text style={s.smallText}>WhatsApp</Text></TouchableOpacity>
              <TouchableOpacity style={[s.small, { backgroundColor: '#B91C1C' }]} onPress={() => confirm('બુકિંગ રદ કરવું?', () => update({ ...data, bookings: data.bookings.filter((x) => x.id !== b.id) }))}>
                <Text style={s.smallText}>રદ</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function ServicesTab({ data, update }: { data: Data; update: (d: Data) => void }) {
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [price, setPrice] = useState('');
  const [shop, setShop] = useState(data.settings.shop);
  const [open, setOpen] = useState(String(data.settings.openMin / 60));
  const [close, setClose] = useState(String(data.settings.closeMin / 60));

  const add = () => {
    const m = parseInt(minutes, 10);
    if (!name.trim() || !m || m < 5) return Alert.alert('સેવાનું નામ અને મિનિટ લખો');
    update({ ...data, services: [...data.services, { id: uid(), name: name.trim(), minutes: m, price: parseInt(price, 10) || 0 }] });
    setName(''); setPrice('');
  };
  const saveSettings = () => {
    const o = parseFloat(open), c = parseFloat(close);
    if (!(o >= 0 && c <= 24 && o < c)) return Alert.alert('સમય ખોટો છે (દા.ત. ૯ થી ૨૦)');
    update({ ...data, settings: { shop: shop.trim() || 'મારી દુકાન', openMin: Math.round(o * 60), closeMin: Math.round(c * 60) } });
    Alert.alert('સેવ થયું');
  };

  return (
    <View>
      <Text style={s.h}>દુકાન</Text>
      <TextInput style={s.input} placeholder="દુકાનનું નામ" value={shop} onChangeText={setShop} />
      <View style={s.row}>
        <TextInput style={[s.input, s.half]} placeholder="ખૂલે (કલાક, 0-24)" keyboardType="numeric" value={open} onChangeText={setOpen} />
        <TextInput style={[s.input, s.half]} placeholder="બંધ (કલાક, 0-24)" keyboardType="numeric" value={close} onChangeText={setClose} />
      </View>
      <TouchableOpacity style={s.btn} onPress={saveSettings}><Text style={s.btnText}>સેવ કરો</Text></TouchableOpacity>

      <Text style={s.h}>સેવાઓ</Text>
      {data.services.map((x) => (
        <View key={x.id} style={[s.card, s.rowBetween]}>
          <Text>{x.name} · {x.minutes} મિનિટ · ₹{x.price}</Text>
          <TouchableOpacity onPress={() => confirm('સેવા કાઢી નાખવી?', () => update({ ...data, services: data.services.filter((y) => y.id !== x.id) }))}>
            <Text style={{ color: '#B91C1C' }}>કાઢો</Text>
          </TouchableOpacity>
        </View>
      ))}
      <TextInput style={s.input} placeholder="નવી સેવાનું નામ" value={name} onChangeText={setName} />
      <View style={s.row}>
        <TextInput style={[s.input, s.half]} placeholder="મિનિટ" keyboardType="numeric" value={minutes} onChangeText={setMinutes} />
        <TextInput style={[s.input, s.half]} placeholder="ભાવ ₹" keyboardType="numeric" value={price} onChangeText={setPrice} />
      </View>
      <TouchableOpacity style={s.btn} onPress={add}><Text style={s.btnText}>સેવા ઉમેરો</Text></TouchableOpacity>
    </View>
  );
}

const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <TouchableOpacity style={[s.chip, on && s.chipOn]} onPress={onPress}>
    <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
  </TouchableOpacity>
);

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { backgroundColor: GREEN, padding: 16, paddingTop: Platform.OS === 'android' ? 40 : 16 },
  title: { color: '#fff', fontSize: 22, fontWeight: '700' },
  sub: { color: '#CCFBF1' },
  body: { padding: 16, paddingBottom: 32 },
  h: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8 },
  muted: { color: '#64748B', padding: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { borderWidth: 1, borderColor: GREEN, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, marginRight: 8, marginBottom: 4 },
  chipOn: { backgroundColor: GREEN },
  chipText: { color: GREEN },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 8 },
  half: { flex: 1, minWidth: 140 },
  btn: { backgroundColor: GREEN, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTitle: { fontWeight: '700', marginBottom: 4 },
  small: { backgroundColor: GREEN, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, marginTop: 8 },
  smallText: { color: '#fff' },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#fff' },
  tab: { flex: 1, padding: 14, alignItems: 'center' },
  tabOn: { borderTopWidth: 3, borderColor: GREEN },
  tabText: { color: '#64748B' },
  tabTextOn: { color: GREEN, fontWeight: '700' },
});
