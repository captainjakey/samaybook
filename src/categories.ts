export type Category = {
  id: string;
  name: string;
  icon: string;
  customer: string; // what to call the people who book: Client, Patient, Student...
  open: number; // default opening hour
  close: number;
  days: boolean[]; // default working days Sun..Sat
  services: { name: string; minutes: number; price: number }[];
};

const ALL = [true, true, true, true, true, true, true];
const MON_SAT = [false, true, true, true, true, true, true];

export const CATEGORIES: Category[] = [
  { id: 'salon', name: 'Salon & Barber', icon: '💈', customer: 'Customer', open: 9, close: 21, days: ALL,
    services: [{ name: 'Haircut', minutes: 30, price: 150 }, { name: 'Beard Trim', minutes: 15, price: 70 }, { name: 'Haircut + Beard', minutes: 45, price: 200 }] },
  { id: 'beauty', name: 'Beauty Parlour', icon: '💅', customer: 'Client', open: 10, close: 20, days: ALL,
    services: [{ name: 'Facial', minutes: 60, price: 600 }, { name: 'Threading', minutes: 15, price: 50 }, { name: 'Hair Spa', minutes: 60, price: 800 }] },
  { id: 'spa', name: 'Spa & Massage', icon: '💆', customer: 'Client', open: 10, close: 21, days: ALL,
    services: [{ name: 'Full Body Massage', minutes: 60, price: 1500 }, { name: 'Head Massage', minutes: 30, price: 500 }] },
  { id: 'clinic', name: 'Doctor / Clinic', icon: '🩺', customer: 'Patient', open: 10, close: 18, days: MON_SAT,
    services: [{ name: 'Consultation', minutes: 15, price: 300 }, { name: 'Follow-up Visit', minutes: 15, price: 150 }] },
  { id: 'dentist', name: 'Dentist', icon: '🦷', customer: 'Patient', open: 10, close: 19, days: MON_SAT,
    services: [{ name: 'Check-up', minutes: 30, price: 300 }, { name: 'Cleaning', minutes: 45, price: 1000 }, { name: 'Root Canal Visit', minutes: 60, price: 3000 }] },
  { id: 'physio', name: 'Physiotherapy', icon: '🏥', customer: 'Patient', open: 9, close: 19, days: MON_SAT,
    services: [{ name: 'Assessment', minutes: 45, price: 600 }, { name: 'Therapy Session', minutes: 45, price: 500 }] },
  { id: 'fitness', name: 'Gym / Yoga / Trainer', icon: '🏋️', customer: 'Member', open: 6, close: 21, days: ALL,
    services: [{ name: 'Personal Training', minutes: 60, price: 500 }, { name: 'Yoga Class', minutes: 60, price: 300 }, { name: 'Trial Session', minutes: 30, price: 0 }] },
  { id: 'tutor', name: 'Tutor / Coaching', icon: '📚', customer: 'Student', open: 8, close: 21, days: MON_SAT,
    services: [{ name: 'One-to-one Class', minutes: 60, price: 400 }, { name: 'Demo Class', minutes: 30, price: 0 }, { name: 'Doubt Session', minutes: 30, price: 200 }] },
  { id: 'garage', name: 'Garage & Mechanic', icon: '🔧', customer: 'Customer', open: 9, close: 19, days: MON_SAT,
    services: [{ name: 'General Service', minutes: 120, price: 1500 }, { name: 'Inspection', minutes: 30, price: 200 }, { name: 'Oil Change', minutes: 45, price: 700 }] },
  { id: 'carwash', name: 'Car Wash & Detailing', icon: '🚗', customer: 'Customer', open: 8, close: 19, days: ALL,
    services: [{ name: 'Basic Wash', minutes: 30, price: 250 }, { name: 'Full Interior Cleaning', minutes: 90, price: 1200 }] },
  { id: 'home', name: 'Home Services', icon: '🛠️', customer: 'Customer', open: 9, close: 19, days: MON_SAT,
    services: [{ name: 'Visit & Inspection', minutes: 30, price: 200 }, { name: 'Repair Work', minutes: 90, price: 600 }] },
  { id: 'pro', name: 'Consultant / CA / Lawyer', icon: '💼', customer: 'Client', open: 10, close: 18, days: MON_SAT,
    services: [{ name: 'First Consultation', minutes: 30, price: 500 }, { name: 'Detailed Meeting', minutes: 60, price: 1500 }] },
  { id: 'pet', name: 'Pet Care & Vet', icon: '🐾', customer: 'Pet Owner', open: 10, close: 19, days: MON_SAT,
    services: [{ name: 'Vet Check-up', minutes: 30, price: 400 }, { name: 'Grooming', minutes: 60, price: 800 }, { name: 'Vaccination', minutes: 15, price: 300 }] },
  { id: 'photo', name: 'Photographer', icon: '📷', customer: 'Client', open: 9, close: 20, days: ALL,
    services: [{ name: 'Portrait Shoot', minutes: 60, price: 2000 }, { name: 'Consultation Call', minutes: 30, price: 0 }] },
  { id: 'other', name: 'Other Business', icon: '🏪', customer: 'Customer', open: 9, close: 18, days: MON_SAT,
    services: [{ name: 'Appointment', minutes: 30, price: 0 }] },
];

export const getCategory = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
