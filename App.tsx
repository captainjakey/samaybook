import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Linking, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { CATEGORIES, getCategory } from './src/categories';
import { dateKey, fmtTime, freeSlots } from './src/slots';
import { emptyData, load, save } from './src/store';
import { Booking, BookingStatus, Data } from './src/types';

const BLUE = '#1D4ED8';
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const uid = () => Math.random().toString(36).slice(2, 10);
const nice = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(y, m - 1, day);
  return `${DAY_SHORT[dt.getDay()]}, ${day} ${dt.toLocaleString('en', { month: 'short' })}`;
};
const ask = (msg: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (window.confirm(msg)) ok(); return; }
  Alert.alert(msg, '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', onPress: ok }]);
};
const tell = (msg: string) => (Platform.OS === 'web' ? window.alert(msg) : Alert.alert(msg));

type Tab = 'bookings' | 'new' | 'setup';

export default function App() {
  const [data, setData] = useState<Data>(emptyData);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('bookings');

  useEffect(() => { load().then((d) => { setData(d); setReady(true); }); }, []);
  const update = (d: Data) => { setData(d); save(d); };

  if (!ready) return <SafeAreaView style={s.root}><Text style={s.muted}>Loading…</Text></SafeAreaView>;
  if (!data.onboarded) return <Onboarding update={update} />;

  const cat = getCategory(data.settings.category);
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.title}>{cat.icon} {data.settings.shop || 'SamayBook'}</Text>
        <Text style={s.sub}>{cat.name} · Appointments</Text>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        {tab === 'bookings' && <BookingsTab data={data} update={update} />}
        {tab === 'new' && <NewBookingTab data={data} update={update} onDone={() => setTab('bookings')} />}
        {tab === 'setup' && <SetupTab data={data} update={update} />}
      </ScrollView>
      <View style={s.tabs}>
        {([['bookings', 'Bookings'], ['new', 'New Booking'], ['setup', 'Setup']] as [Tab, string][]).map(([k, label]) => (
          <TouchableOpacity key={k} style={[s.tab, tab === k && s.tabOn]} onPress={() => setTab(k)}>
            <Text style={[s.tabText, tab === k && s.tabTextOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

function Onboarding({ update }: { update: (d: Data) => void }) {
  const [catId, setCatId] = useState('');
  const [shop, setShop] = useState('');

  const start = () => {
    if (!catId) return tell('Please choose your business type.');
    if (!shop.trim()) return tell('Please enter your business name.');
    const c = getCategory(catId);
    update({
      onboarded: true,
      bookings: [],
      services: c.services.map((x) => ({ ...x, id: uid() })),
      settings: { shop: shop.trim(), category: c.id, openMin: c.open * 60, closeMin: c.close * 60, workingDays: [...c.days] },
    });
  };

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.title}>Welcome to SamayBook</Text>
        <Text style={s.sub}>Simple appointment booking for your business</Text>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <Text style={s.h}>1. What kind of business do you run?</Text>
        <View style={s.grid}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity key={c.id} style={[s.catCard, catId === c.id && s.catOn]} onPress={() => setCatId(c.id)}>
              <Text style={{ fontSize: 26 }}>{c.icon}</Text>
              <Text style={[s.catText, catId === c.id && { color: '#fff' }]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.h}>2. Business name</Text>
        <TextInput style={s.input} placeholder="e.g. Royal Hair Studio" value={shop} onChangeText={setShop} />
        <Text style={s.muted}>We will add sample services and working hours for you. You can change everything later in Setup.</Text>
        <TouchableOpacity style={s.btn} onPress={start}><Text style={s.btnText}>Get Started</Text></TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function NewBookingTab({ data, update, onDone }: { data: Data; update: (d: Data) => void; onDone: () => void }) {
  const cat = getCategory(data.settings.category);
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const [serviceId, setServiceId] = useState(data.services[0]?.id ?? '');
  const [date, setDate] = useState(dateKey(days[0]));
  const [start, setStart] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  const service = data.services.find((x) => x.id === serviceId) ?? data.services[0];
  const now = new Date();
  const nowMin = date === dateKey(now) ? now.getHours() * 60 + now.getMinutes() : undefined;
  const slots = service ? freeSlots(date, service, data.bookings, data.services, data.settings, nowMin) : [];
  const dayOff = data.settings.workingDays[new Date(date + 'T00:00:00').getDay()] === false;

  if (!data.services.length) return <Text style={s.muted}>Add at least one service in Setup first.</Text>;

  const submit = () => {
    if (!service || start === null) return tell('Please choose a time slot.');
    if (!name.trim()) return tell(`Please enter the ${cat.customer.toLowerCase()}'s name.`);
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) return tell('Please enter a valid 10-digit mobile number.');
    const b: Booking = {
      id: uid(), serviceId: service.id, date, start, customer: name.trim(), phone: digits.slice(-10),
      note: note.trim() || undefined, status: 'booked', createdAt: Date.now(),
    };
    update({ ...data, bookings: [...data.bookings, b] });
    setStart(null); setName(''); setPhone(''); setNote('');
    onDone();
  };

  return (
    <View>
      <Text style={s.h}>Service</Text>
      <View style={s.row}>
        {data.services.map((x) => (
          <Chip key={x.id} on={x.id === service?.id} label={`${x.name} · ₹${x.price}`} onPress={() => { setServiceId(x.id); setStart(null); }} />
        ))}
      </View>
      <Text style={s.h}>Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {days.map((d) => (
          <Chip key={dateKey(d)} on={dateKey(d) === date} label={`${DAY_SHORT[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`} onPress={() => { setDate(dateKey(d)); setStart(null); }} />
        ))}
      </ScrollView>
      <Text style={s.h}>Available time</Text>
      {dayOff ? <Text style={s.muted}>Closed on this day.</Text>
        : slots.length === 0 ? <Text style={s.muted}>No free slots on this day. Try another date.</Text>
        : <View style={s.row}>{slots.map((t) => <Chip key={t} on={t === start} label={fmtTime(t)} onPress={() => setStart(t)} />)}</View>}
      <Text style={s.h}>{cat.customer} details</Text>
      <TextInput style={s.input} placeholder="Full name" value={name} onChangeText={setName} />
      <TextInput style={s.input} placeholder="Mobile number" keyboardType="phone-pad" maxLength={13} value={phone} onChangeText={setPhone} />
      <TextInput style={s.input} placeholder="Note (optional)" value={note} onChangeText={setNote} />
      <TouchableOpacity style={s.btn} onPress={submit}><Text style={s.btnText}>Confirm Booking</Text></TouchableOpacity>
    </View>
  );
}

function BookingsTab({ data, update }: { data: Data; update: (d: Data) => void }) {
  const today = dateKey(new Date());
  const sorted = [...data.bookings].sort((a, b) => (a.date + String(1000 + a.start)).localeCompare(b.date + String(1000 + b.start)));
  const todays = sorted.filter((b) => b.date === today);
  const upcoming = sorted.filter((b) => b.date > today && b.status === 'booked');
  const price = (b: Booking) => data.services.find((x) => x.id === b.serviceId)?.price ?? 0;
  const earned = todays.filter((b) => b.status === 'done').reduce((t, b) => t + price(b), 0);
  const pending = todays.filter((b) => b.status === 'booked').length;

  const setStatus = (id: string, status: BookingStatus) =>
    update({ ...data, bookings: data.bookings.map((b) => (b.id === id ? { ...b, status } : b)) });

  const msg = (b: Booking) => {
    const sv = data.services.find((x) => x.id === b.serviceId);
    return `Hello ${b.customer}, your appointment at ${data.settings.shop} is confirmed.\n${sv?.name ?? 'Appointment'} on ${nice(b.date)} at ${fmtTime(b.start)}.\nPlease reply here if you need to reschedule. Thank you!`;
  };

  const Card = ({ b }: { b: Booking }) => {
    const sv = data.services.find((x) => x.id === b.serviceId);
    return (
      <View style={s.card}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>{fmtTime(b.start)} · {b.customer}</Text>
          {b.status !== 'booked' && <Text style={[s.badge, b.status === 'done' ? s.badgeOk : s.badgeBad]}>{b.status === 'done' ? 'Completed' : 'No-show'}</Text>}
        </View>
        {b.date !== today && <Text style={s.muted}>{nice(b.date)}</Text>}
        <Text style={s.muted}>{sv ? `${sv.name} · ₹${sv.price}` : 'Service removed'}{b.note ? `\nNote: ${b.note}` : ''}</Text>
        <View style={s.row}>
          <Small label="Call" onPress={() => Linking.openURL(`tel:${b.phone}`)} />
          <Small label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/91${b.phone}?text=${encodeURIComponent(msg(b))}`)} />
          {b.status === 'booked' && <Small label="Done" color="#15803D" onPress={() => setStatus(b.id, 'done')} />}
          {b.status === 'booked' && <Small label="No-show" color="#B45309" onPress={() => setStatus(b.id, 'noshow')} />}
          <Small label="Delete" color="#B91C1C" onPress={() => ask('Delete this booking?', () => update({ ...data, bookings: data.bookings.filter((x) => x.id !== b.id) }))} />
        </View>
      </View>
    );
  };

  return (
    <View>
      <View style={s.stats}>
        <Stat n={String(todays.length)} label="Today" />
        <Stat n={String(pending)} label="Pending" />
        <Stat n={`₹${earned}`} label="Earned today" />
      </View>
      <Text style={s.h}>Today · {nice(today)}</Text>
      {todays.length === 0 ? <Text style={s.muted}>No bookings today.</Text> : todays.map((b) => <Card key={b.id} b={b} />)}
      <Text style={s.h}>Upcoming</Text>
      {upcoming.length === 0 ? <Text style={s.muted}>No upcoming bookings.</Text> : upcoming.map((b) => <Card key={b.id} b={b} />)}
    </View>
  );
}

function SetupTab({ data, update }: { data: Data; update: (d: Data) => void }) {
  const st = data.settings;
  const [shop, setShop] = useState(st.shop);
  const [open, setOpen] = useState(String(st.openMin / 60));
  const [close, setClose] = useState(String(st.closeMin / 60));
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [price, setPrice] = useState('');

  const saveShop = () => {
    const o = parseFloat(open), c = parseFloat(close);
    if (!(o >= 0 && c <= 24 && o < c)) return tell('Please enter valid hours, e.g. opens 9 and closes 18 (24-hour format).');
    update({ ...data, settings: { ...st, shop: shop.trim() || st.shop, openMin: Math.round(o * 60), closeMin: Math.round(c * 60) } });
    tell('Saved.');
  };
  const toggleDay = (i: number) => {
    const w = [...st.workingDays]; w[i] = !w[i];
    update({ ...data, settings: { ...st, workingDays: w } });
  };
  const addService = () => {
    const m = parseInt(minutes, 10);
    if (!name.trim() || !m || m < 5) return tell('Enter a service name and its duration in minutes.');
    update({ ...data, services: [...data.services, { id: uid(), name: name.trim(), minutes: m, price: parseInt(price, 10) || 0 }] });
    setName(''); setPrice('');
  };
  const changeBusiness = (id: string) => {
    const c = getCategory(id);
    ask(`Switch to ${c.name}? This replaces your services with ${c.name} samples. Bookings are kept.`, () =>
      update({
        ...data,
        services: c.services.map((x) => ({ ...x, id: uid() })),
        settings: { ...st, category: c.id, openMin: c.open * 60, closeMin: c.close * 60, workingDays: [...c.days] },
      }));
  };

  return (
    <View>
      <Text style={s.h}>Business</Text>
      <TextInput style={s.input} placeholder="Business name" value={shop} onChangeText={setShop} />
      <View style={s.row}>
        <TextInput style={[s.input, s.half]} placeholder="Opens at (0-24)" keyboardType="numeric" value={open} onChangeText={setOpen} />
        <TextInput style={[s.input, s.half]} placeholder="Closes at (0-24)" keyboardType="numeric" value={close} onChangeText={setClose} />
      </View>
      <Text style={s.muted}>Use 24-hour format. Example: 9 and 18 means 9 AM to 6 PM.</Text>
      <Text style={s.h}>Working days</Text>
      <View style={s.row}>
        {DAY_SHORT.map((d, i) => <Chip key={d} on={st.workingDays[i]} label={d} onPress={() => toggleDay(i)} />)}
      </View>
      <TouchableOpacity style={s.btn} onPress={saveShop}><Text style={s.btnText}>Save</Text></TouchableOpacity>

      <Text style={s.h}>Services</Text>
      {data.services.map((x) => (
        <View key={x.id} style={[s.card, s.rowBetween]}>
          <Text style={{ flex: 1 }}>{x.name} · {x.minutes} min · ₹{x.price}</Text>
          <TouchableOpacity onPress={() => ask('Remove this service?', () => update({ ...data, services: data.services.filter((y) => y.id !== x.id) }))}>
            <Text style={{ color: '#B91C1C' }}>Remove</Text>
          </TouchableOpacity>
        </View>
      ))}
      <TextInput style={s.input} placeholder="New service name" value={name} onChangeText={setName} />
      <View style={s.row}>
        <TextInput style={[s.input, s.half]} placeholder="Minutes" keyboardType="numeric" value={minutes} onChangeText={setMinutes} />
        <TextInput style={[s.input, s.half]} placeholder="Price ₹" keyboardType="numeric" value={price} onChangeText={setPrice} />
      </View>
      <TouchableOpacity style={s.btn} onPress={addService}><Text style={s.btnText}>Add Service</Text></TouchableOpacity>

      <Text style={s.h}>Change business type</Text>
      <View style={s.row}>
        {CATEGORIES.map((c) => <Chip key={c.id} on={c.id === st.category} label={`${c.icon} ${c.name}`} onPress={() => changeBusiness(c.id)} />)}
      </View>
    </View>
  );
}

const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <TouchableOpacity style={[s.chip, on && s.chipOn]} onPress={onPress}>
    <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
  </TouchableOpacity>
);
const Small = ({ label, onPress, color = BLUE }: { label: string; onPress: () => void; color?: string }) => (
  <TouchableOpacity style={[s.small, { backgroundColor: color }]} onPress={onPress}><Text style={s.smallText}>{label}</Text></TouchableOpacity>
);
const Stat = ({ n, label }: { n: string; label: string }) => (
  <View style={s.stat}><Text style={s.statN}>{n}</Text><Text style={s.statL}>{label}</Text></View>
);

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { backgroundColor: BLUE, padding: 16, paddingTop: Platform.OS === 'android' ? 40 : 16 },
  title: { color: '#fff', fontSize: 22, fontWeight: '700' },
  sub: { color: '#DBEAFE' },
  body: { padding: 16, paddingBottom: 32 },
  h: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8, color: '#0F172A' },
  muted: { color: '#64748B', paddingVertical: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catCard: { width: '47%', backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 12, alignItems: 'center' },
  catOn: { backgroundColor: BLUE, borderColor: BLUE },
  catText: { marginTop: 4, textAlign: 'center', fontWeight: '600', color: '#0F172A' },
  chip: { borderWidth: 1, borderColor: BLUE, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, marginRight: 8, marginBottom: 4 },
  chipOn: { backgroundColor: BLUE },
  chipText: { color: BLUE },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 8 },
  half: { flex: 1, minWidth: 140 },
  btn: { backgroundColor: BLUE, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTitle: { fontWeight: '700', marginBottom: 2 },
  badge: { fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  badgeOk: { backgroundColor: '#DCFCE7', color: '#166534' },
  badgeBad: { backgroundColor: '#FEF3C7', color: '#92400E' },
  small: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, marginTop: 8 },
  smallText: { color: '#fff', fontSize: 13 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: 10, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  statN: { fontSize: 20, fontWeight: '700', color: BLUE },
  statL: { color: '#64748B', fontSize: 12 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#fff' },
  tab: { flex: 1, padding: 14, alignItems: 'center' },
  tabOn: { borderTopWidth: 3, borderColor: BLUE },
  tabText: { color: '#64748B' },
  tabTextOn: { color: BLUE, fontWeight: '700' },
});
