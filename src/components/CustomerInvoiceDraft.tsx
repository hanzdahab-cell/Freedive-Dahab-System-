import { ErpDateTimePicker } from './ui/date-time-picker';
import { ErpSelect } from './ui/erp-select';
import { useMemo, useState } from 'react';
import { Check, Loader2, Plus, X } from 'lucide-react';
import type { PosCatalogItem, Student } from '../types';
import { calculateCustomerDraftTotal, countAccommodationNights } from '../utils/accommodationPricing';

export interface CustomerInvoiceDraftPayload {
  customer: { student_id: string; first_name: string; last_name: string; email: string; phone: string; whatsapp: string; whatsapp_status: 'available' | 'not_available' | 'confirm_later' | 'contacted' | ''; transfer_status: 'required' | 'not_required' | 'confirm_later' | 'arranged' | ''; needs_accommodation: boolean | null; needs_airport_transfer: boolean | null; arrival_date: string; departure_date: string; flight_number: string; airline_name: string; flight_arrival_at: string; transportation_requirements: string; hotel_name: string; assigned_driver: string; notes: string; course_start_date: string };
  invoice: { issue_date: string; due_date: string; currency: string; tax_rate: number; items: Array<{ category: string; description: string; quantity: number; unit_price: number; check_in_date?: string; check_out_date?: string; service_start_date?: string; service_start_time?: string }> };
}

interface DraftItem { catalogId: string; description: string; category: string; price: string; currency: string; startDate: string; startTime: string; }
interface Props { catalog: PosCatalogItem[]; students: Student[]; onSave: (payload: CustomerInvoiceDraftPayload) => Promise<void>; onCancel: () => void; }

const inputClass = 'w-full min-w-28 rounded-md border border-slate-200 bg-white px-2 py-2 text-xs text-slate-800 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400';
const selectClass = `${inputClass} cursor-pointer`;
const blankItem = (): DraftItem => ({ catalogId: '', description: '', category: 'other', price: '', currency: '', startDate: '', startTime: '' });
const categoryForGroup = (group: string) => group === 'Courses' ? 'course' : group === 'Packages' ? 'package' : group === 'Training' ? 'training' : group === 'Activities' ? 'activity' : group === 'Accommodation' ? 'accommodation' : group === 'Shop' ? 'shop' : 'gear_rental';
const transferModes = ['Airport transfer', 'Hotel transfer', 'Taxi', 'Own transport'];
const currentCairoDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export function CustomerInvoiceDraft({ catalog, students, onSave, onCancel }: Props) {
  const activeCatalog = useMemo(() => catalog.filter((item) => item.is_active), [catalog]);
  const [date, setDate] = useState(currentCairoDate);
  const [studentId, setStudentId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [items, setItems] = useState<DraftItem[]>([blankItem()]);
  const [accommodation, setAccommodation] = useState('');
  const [arrival, setArrival] = useState('');
  const [departure, setDeparture] = useState('');
  const [transferStatus, setTransferStatus] = useState<'required' | 'not_required' | 'confirm_later' | 'arranged' | ''>('');
  const [transport, setTransport] = useState('');
  const [transportNotes, setTransportNotes] = useState('');
  const [flight, setFlight] = useState('');
  const [airline, setAirline] = useState('');
  const [flightDate, setFlightDate] = useState('');
  const [flightTime, setFlightTime] = useState('');
  const [hotel, setHotel] = useState('');
  const [driver, setDriver] = useState('');
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const selectedStudent = students.find((student) => student.id === studentId);
  const accommodationNights = countAccommodationNights(arrival, departure);
  const accommodationOptions = activeCatalog.filter((item) => item.group === 'Accommodation' || item.category === 'accommodation');
  const currency = items.find((item) => item.currency)?.currency || 'EUR';
  const total = calculateCustomerDraftTotal(items, accommodationNights);

  const changeAccommodation = (roomName: string) => {
    setAccommodation(roomName);
    setItems((current) => {
      const otherItems = current.filter((item) => item.category !== 'accommodation');
      if (!roomName.trim()) return otherItems;
      const room = accommodationOptions.find((item) => item.name.toLowerCase() === roomName.trim().toLowerCase());
      return [...otherItems, {
        catalogId: room?.id || '__custom_accommodation__',
        description: room?.name || roomName,
        category: 'accommodation',
        price: room?.price == null ? '' : String(room.price),
        currency: room?.price_currency || currency,
        startDate: arrival,
        startTime: '',
      }];
    });
  };
  const changeItemDescription = (index: number, value: string) => setItems((current) => current.map((item, itemIndex) => {
    if (itemIndex !== index) return item;
    const selected = activeCatalog.find((catalogItem) => catalogItem.name.toLowerCase() === value.trim().toLowerCase());
    if (selected) return { catalogId: selected.id, description: selected.name, category: selected.category || categoryForGroup(selected.group), price: selected.price == null ? '0' : String(selected.price), currency: selected.price_currency || currency, startDate: item.startDate, startTime: item.startTime };
    return { ...item, catalogId: value ? '__custom__' : '', description: value, category: 'other', price: item.catalogId === '__custom__' ? item.price : '', currency: item.currency || currency };
  }));
  const updateItem = (index: number, updates: Partial<DraftItem>) => setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...updates } : item));
  const clearCustomerDetails = () => {
    setStudentId('');
    setWhatsapp('');
    setArrival('');
    setDeparture('');
    setAccommodation('');
    setTransferStatus('');
    setTransport('');
    setTransportNotes('');
    setFlight('');
    setAirline('');
    setFlightDate('');
    setFlightTime('');
    setHotel('');
    setDriver('');
    setComments('');
  };
  const selectCustomer = (id: string) => {
    const customer = students.find((entry) => entry.id === id);
    if (!customer) {
      clearCustomerDetails();
      return;
    }
    setStudentId(id);
    setFullName(`${customer.first_name} ${customer.last_name}`.trim());
    setEmail(customer.email);
    setWhatsapp(customer?.whatsapp || '');
    setArrival(customer?.arrival_date || '');
    setDeparture(customer?.departure_date || '');
    setAccommodation('');
    const nextTransferStatus = customer?.transfer_status || (customer?.needs_airport_transfer ? 'required' : customer?.needs_airport_transfer === 0 ? 'not_required' : '');
    setTransferStatus(nextTransferStatus);
    const savedTransport = customer?.transportation_requirements?.trim() || '';
    setTransport(transferModes.includes(savedTransport) ? savedTransport : (nextTransferStatus === 'required' ? 'Airport transfer' : ''));
    setTransportNotes(savedTransport && !transferModes.includes(savedTransport) && savedTransport !== 'Not required' ? savedTransport : '');
    setFlight(customer?.flight_number || '');
    setAirline(customer?.airline_name || '');
    setFlightDate(customer?.flight_arrival_at?.slice(0, 10) || '');
    setFlightTime(customer?.flight_arrival_at?.slice(11, 16) || '');
    setHotel(customer?.hotel_name || '');
    setDriver(customer?.assigned_driver || '');
    setComments(customer?.notes || '');
  };
  const editCustomerIdentity = (nextName: string, nextEmail: string) => {
    setFullName(nextName);
    setEmail(nextEmail);
    const normalizedEmail = nextEmail.trim().toLowerCase();
    const normalizedName = nextName.trim().replace(/\s+/g, ' ').toLowerCase();
    const exactEmailMatch = normalizedEmail ? students.find((student) => student.email.trim().toLowerCase() === normalizedEmail) : undefined;
    const exactNameMatches = normalizedName ? students.filter((student) => `${student.first_name} ${student.last_name}`.trim().replace(/\s+/g, ' ').toLowerCase() === normalizedName) : [];
    const matched = exactEmailMatch || (exactNameMatches.length === 1 ? exactNameMatches[0] : undefined);
    if (matched) {
      if (matched.id !== studentId) selectCustomer(matched.id);
    } else if (studentId) {
      clearCustomerDetails();
      setFullName(nextName);
      setEmail(nextEmail);
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError('');
    const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
    if (nameParts.length < 2 || !/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Enter the customer’s full name and a valid email.'); return; }
    if (items.some((item) => !item.description.trim() || item.price === '' || !Number.isFinite(Number(item.price)) || Number(item.price) < 0)) { setError('Enter an item description and valid price. Free items may be entered as 0.'); return; }
    if (items.some((item) => item.category === 'accommodation') && accommodationNights < 1) { setError('Enter valid arrival and check-out dates for accommodation.'); return; }
    if (new Set(items.map((item) => item.currency).filter(Boolean)).size > 1) { setError('Invoice items must use the same currency.'); return; }
    if (arrival && departure && departure < arrival) { setError('Check-out date cannot be before arrival.'); return; }
    setSaving(true);
    try {
      const invoiceDate = date || currentCairoDate();
      const payload: CustomerInvoiceDraftPayload = { customer: {
        student_id: studentId, first_name: nameParts[0], last_name: nameParts.slice(1).join(' '), email: email.trim(), phone: selectedStudent?.phone || '', whatsapp,
        whatsapp_status: whatsapp ? (selectedStudent?.whatsapp_status || 'available') : 'not_available', transfer_status: transferStatus,
        needs_accommodation: accommodation || items.some((item) => item.category === 'accommodation') ? true : selectedStudent?.needs_accommodation === 0 ? false : null,
        needs_airport_transfer: transferStatus === 'required' ? true : transferStatus === 'not_required' ? false : null, arrival_date: arrival, departure_date: departure,
        flight_number: flight, airline_name: airline, flight_arrival_at: flightDate && flightTime ? `${flightDate}T${flightTime}` : '',
        transportation_requirements: transferStatus === 'not_required' ? 'Not required' : [transport, transportNotes].filter(Boolean).join(' · '), hotel_name: hotel, assigned_driver: driver, notes: comments,
        course_start_date: items.find((item) => item.startDate)?.startDate || '',
      }, invoice: { issue_date: invoiceDate, due_date: invoiceDate, currency, tax_rate: 0, items: items.map((item) => ({ category: item.category, description: item.description.trim(), quantity: item.category === 'accommodation' ? accommodationNights : 1, unit_price: Number(item.price), ...(item.category === 'accommodation' ? { check_in_date: arrival, check_out_date: departure } : {}), ...(item.startDate ? { service_start_date: item.startDate } : {}), ...(item.startDate && item.startTime ? { service_start_time: item.startTime } : {}) })) } };
      await onSave(payload);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save the customer and invoice.'); }
    finally { setSaving(false); }
  };

  const itemSuggestions = activeCatalog.map((entry) => <option key={entry.id} value={entry.name} label={entry.price == null ? entry.name : `${entry.price} ${entry.price_currency}`} />);
  const statusClass = `${selectClass} ${transferStatus === 'required' ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100' : transferStatus === 'not_required' ? 'border-blue-300 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100' : ''}`;

  return <tr className="bg-blue-50/60 align-top dark:bg-slate-900/70">
    <td className="sticky left-0 z-[1] bg-blue-50 px-2 py-2 dark:bg-slate-900"><div className="flex gap-1"><button type="button" onClick={submit as unknown as React.MouseEventHandler<HTMLButtonElement>} aria-label="Save customer and create invoice" disabled={saving} className="rounded-md bg-emerald-600 p-1.5 text-white disabled:opacity-50">{saving ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}</button><button type="button" onClick={onCancel} aria-label="Cancel new row" className="rounded-md bg-blue-100 p-1.5 text-blue-900 hover:bg-blue-200 dark:bg-slate-800 dark:text-blue-100 dark:hover:bg-slate-700"><X size={16} /></button></div></td>
    <td className="p-2"><ErpDateTimePicker aria-label="Invoice date (defaults to today)" type="date" className={inputClass} value={date} onChange={(event) => setDate(event.target.value)} /></td>
    <td className="min-w-64 space-y-1 p-2">
      <ErpSelect aria-label="Use saved contact" className={selectClass} value={studentId} onChange={(event) => event.target.value ? selectCustomer(event.target.value) : clearCustomerDetails()}>
        <option value="">Use saved contact…</option>
        {students.map((student) => <option key={student.id} value={student.id}>{student.first_name} {student.last_name} · {student.email}</option>)}
      </ErpSelect>
      <input aria-label="Customer full name" autoComplete="name" className={inputClass} placeholder="Full name" value={fullName} onChange={(event) => editCustomerIdentity(event.target.value, email)} />
      <input aria-label="Customer email" type="email" autoComplete="email" className={inputClass} placeholder="Email address" value={email} onChange={(event) => editCustomerIdentity(fullName, event.target.value)} />
      {selectedStudent && <div className="text-[10px] text-emerald-700 dark:text-emerald-300">Saved contact selected · contact details filled</div>}
    </td>
    <td className="min-w-48 p-2"><input aria-label="Customer WhatsApp number" type="tel" autoComplete="tel" className={`${inputClass} rounded-full font-semibold`} placeholder="Type WhatsApp number" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} /></td>
    <td className="min-w-64 space-y-2 p-2">{items.map((item, index) => <div key={index} className="space-y-1 rounded-md border border-slate-200 p-1.5 dark:border-slate-700"><input aria-label={`Item ${index + 1} description`} list={`customer-invoice-items-${index}`} maxLength={200} className={inputClass} placeholder="Type item or choose a suggestion" value={item.description} onChange={(event) => changeItemDescription(index, event.target.value)} /><datalist id={`customer-invoice-items-${index}`}>{itemSuggestions}</datalist><div className="flex gap-1"><input aria-label={`Item ${index + 1} price`} type="number" min="0" step="0.01" className={inputClass} placeholder="Price (0 allowed)" value={item.price} onChange={(event) => updateItem(index, { price: event.target.value })} /><ErpSelect aria-label={`Item ${index + 1} currency`} className={selectClass} value={item.currency || currency} onChange={(event) => updateItem(index, { currency: event.target.value })}><option>EUR</option><option>EGP</option></ErpSelect></div>{item.category === 'accommodation' && accommodationNights > 0 && <p className="text-[10px] text-violet-700 dark:text-violet-300">{accommodationNights} nights · total {new Intl.NumberFormat('en', { style: 'currency', currency: item.currency || currency }).format(accommodationNights * Number(item.price || 0))}</p>}<div className="grid grid-cols-2 gap-1"><ErpDateTimePicker aria-label={`Item ${index + 1} start date`} type="date" className={inputClass} value={item.startDate} onChange={(event) => updateItem(index, { startDate: event.target.value, startTime: event.target.value ? item.startTime : '' })} /><ErpDateTimePicker aria-label={`Item ${index + 1} start time`} type="time" disabled={!item.startDate} className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-50`} value={item.startTime} onChange={(event) => updateItem(index, { startTime: event.target.value })} /></div>{items.length > 1 && <button type="button" className="text-[10px] text-rose-600" onClick={() => setItems((current) => current.filter((_, i) => i !== index))}>Remove item</button>}</div>)}<button type="button" className="inline-flex items-center gap-1 px-1 py-1 text-[11px] font-semibold text-blue-700" onClick={() => setItems((current) => [...current, blankItem()])}><Plus size={13} />Add item</button></td>
    <td className="min-w-36 p-2 text-xs text-blue-900 dark:text-blue-100">{items.filter((item) => item.startDate).map((item, index) => <div key={`${item.description}-${index}`} className="mb-1 whitespace-nowrap">{item.description}: {item.startDate}{item.startTime ? ` · ${item.startTime}` : ''}</div>)}{!items.some((item) => item.startDate) && <span>Set dates per item</span>}</td>
    <td className="min-w-56 space-y-1 p-2"><input aria-label="Accommodation room or lodging" list="customer-accommodation-items" className={inputClass} placeholder="Type room or lodging" value={accommodation} onChange={(event) => changeAccommodation(event.target.value)} /><datalist id="customer-accommodation-items">{accommodationOptions.map((room) => <option key={room.id} value={room.name} label={room.price == null ? room.name : `${room.price} ${room.price_currency} / night`} />)}</datalist><ErpDateTimePicker aria-label="Accommodation check-in date" type="date" className={inputClass} value={arrival} onChange={(event) => { setArrival(event.target.value); setItems((current) => current.map((item) => item.category === 'accommodation' ? { ...item, startDate: event.target.value } : item)); }} /><ErpDateTimePicker aria-label="Accommodation check-out date" type="date" min={arrival || undefined} value={departure} onChange={(event) => setDeparture(event.target.value)} className={inputClass} />{accommodationNights > 0 && <span className="block text-[10px] text-slate-700 dark:text-slate-300">{accommodationNights} {accommodationNights === 1 ? 'night' : 'nights'}{items.find((item) => item.category === 'accommodation') ? ` · ${new Intl.NumberFormat('en', { style: 'currency', currency: items.find((item) => item.category === 'accommodation')?.currency || currency }).format(accommodationNights * Number(items.find((item) => item.category === 'accommodation')?.price || 0))}` : ''}</span>}</td>
    <td className="min-w-40 p-2 text-xs text-blue-900 dark:text-blue-100">{arrival || departure ? <span className="whitespace-nowrap">{arrival || '—'} → {departure || '—'}</span> : <span>Dates not set</span>}</td>
    <td className="min-w-64 space-y-1 p-2"><ErpSelect aria-label="Transportation status" className={statusClass} value={transferStatus} onChange={(event) => setTransferStatus(event.target.value as typeof transferStatus)}><option value="">Choose transfer…</option><option value="required">Airport transfer · Required</option><option value="not_required">Not required</option><option value="confirm_later">Confirm later</option><option value="arranged">Arranged</option></ErpSelect>{transferStatus === 'required' && <input aria-label="Transfer type" list="customer-transfer-modes" className={inputClass} placeholder="Type transfer type" value={transport} onChange={(event) => setTransport(event.target.value)} />}<datalist id="customer-transfer-modes">{transferModes.map((mode) => <option key={mode} value={mode} />)}</datalist><input aria-label="Transportation details" className={inputClass} placeholder="Pickup or transport details" value={transportNotes} onChange={(event) => setTransportNotes(event.target.value)} /><input aria-label="Flight number and airline" className={inputClass} placeholder="Flight number | Airline" value={[flight, airline].filter(Boolean).join(' | ')} onChange={(event) => { const [nextFlight = '', ...rest] = event.target.value.split('|'); setFlight(nextFlight.trim()); setAirline(rest.join('|').trim()); }} /><div className="flex gap-1"><ErpDateTimePicker aria-label="Flight arrival date" type="date" className={inputClass} value={flightDate} onChange={(event) => setFlightDate(event.target.value)} /><ErpDateTimePicker aria-label="Flight arrival time" type="time" className={inputClass} value={flightTime} onChange={(event) => setFlightTime(event.target.value)} /></div><div className="flex gap-1"><input aria-label="Hotel name" className={inputClass} placeholder="Hotel" value={hotel} onChange={(event) => setHotel(event.target.value)} /><input aria-label="Assigned driver" className={inputClass} placeholder="Driver" value={driver} onChange={(event) => setDriver(event.target.value)} /></div></td>
    <td className="p-2 text-right font-data text-slate-700 dark:text-slate-300">{total ? new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(0) : '—'}</td><td className="p-2 text-right font-data text-slate-700 dark:text-slate-200">{total ? new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(total) : '—'}</td>
    <td className="min-w-48 p-2"><textarea aria-label="Comments" className={inputClass} rows={2} placeholder="Comments" value={comments} onChange={(event) => setComments(event.target.value)} />{error && <div role="alert" className="mt-2 min-w-48 text-[11px] font-medium text-rose-600">{error}</div>}</td>
  </tr>;
}
