'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import type { WorkingHour, AppointmentType } from '@/lib/types';

import { brusselsToday, getBookingSlots, isPublicBookingClosed } from '@/lib/booking-time';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMonthGrid(year: number, month: number): (Date | null)[] {
  const first  = new Date(Date.UTC(year, month, 1));
  const last   = new Date(Date.UTC(year, month + 1, 0));
  const offset = (first.getUTCDay() + 6) % 7;
  const cells: (Date | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= last.getUTCDate(); d++) cells.push(new Date(Date.UTC(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime();
}

// ─── Export ───────────────────────────────────────────────────────────────────

export interface AppointmentSelection {
  date: Date;
  time: string;
  type: AppointmentType;
}

interface Props {
  onChange: (selection: AppointmentSelection | null) => void;
  language: string;
}

export default function InlineAppointmentPicker({ onChange, language }: Props) {
  const now = new Date();
  const today = brusselsToday(now);
  const english = language === 'en';
  const locale = english ? 'en-GB' : 'nl-BE';
  const DAY_LABELS = english ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];

  const [monthOffset, setMonthOffset]   = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<AppointmentType | null>(null);

  const [workingHours, setWorkingHours] = useState<WorkingHour[]>([]);
  const [apptTypes, setApptTypes]       = useState<AppointmentType[]>([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/working-hours').then((r) => r.json()),
      fetch('/api/appointment-types').then((r) => r.json()),
    ]).then(([hours, types]) => {
      const wh = Array.isArray(hours) ? hours : [];
      const at = (Array.isArray(types) ? types : []).filter(
        (t: AppointmentType) => t.active && !t.requires_package
      );
      setWorkingHours(wh);
      setApptTypes(at);
      if (at.length > 0) setSelectedType(at[0]);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Notify parent whenever selection changes
  useEffect(() => {
    if (selectedDate && selectedTime && selectedType) {
      onChange({ date: selectedDate, time: selectedTime, type: selectedType });
    } else {
      onChange(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, selectedTime, selectedType]);

  const viewYearAdj  = today.getUTCFullYear() + Math.floor((today.getUTCMonth() + monthOffset) / 12);
  const viewMonth    = (today.getUTCMonth() + monthOffset + 120) % 12;
  const grid         = getMonthGrid(viewYearAdj, viewMonth);
  const whForDay     = (d: Date) => workingHours.find((w) => w.day_of_week === d.getUTCDay());
  const slotsForDay = (day: Date) => {
    const hours = whForDay(day);
    return hours && selectedType ? getBookingSlots(day, hours, selectedType.duration_minutes, now) : [];
  };
  const timeSlots = selectedDate ? slotsForDay(selectedDate) : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <span className="w-5 h-5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (apptTypes.length === 0 || !workingHours.some(hours => hours.is_active)) {
    return (
      <p className="text-sm text-slate-400 text-center py-4">
        {english ? 'No appointment types available. Send us a message instead.' : 'Geen beschikbare sessies. Stuur ons direct een bericht.'}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">{english ? 'All times are Belgian local time (Europe/Brussels).' : 'Alle tijdstippen zijn in Belgische tijd (Europe/Brussels).'} </p>
      {/* Type selector — only shown when multiple types */}
      {apptTypes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {apptTypes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setSelectedType(t); setSelectedDate(null); setSelectedTime(null); }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-semibold transition-all ${
                selectedType?.id === t.id
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              <Clock size={13} />
              {t.name}
              <span className={`text-xs ml-0.5 ${selectedType?.id === t.id ? 'text-blue-200' : 'text-slate-400'}`}>
                {t.duration_minutes} min
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Selected type summary (single type) */}
      {apptTypes.length === 1 && selectedType && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Clock size={13} className="text-blue-400" />
          <span className="font-semibold text-slate-700">{selectedType.name}</span>
          <span>— {selectedType.duration_minutes} min</span>
          {selectedType.max_per_user === 1 && (
            <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded-lg">{english ? 'Free' : 'Gratis'}</span>
          )}
        </div>
      )}

      {/* Month nav + calendar grid */}
      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
        {/* Month navigation */}
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => { if (monthOffset > 0) { setMonthOffset((o) => o - 1); setSelectedDate(null); setSelectedTime(null); } }}
            aria-label={english ? 'Previous month' : 'Vorige maand'}
            disabled={monthOffset === 0}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="text-sm font-bold text-slate-800">
            {new Date(Date.UTC(viewYearAdj, viewMonth, 1)).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })}
          </span>
          <button
            type="button"
            onClick={() => { if (monthOffset < 3) { setMonthOffset((o) => o + 1); setSelectedDate(null); setSelectedTime(null); } }}
            aria-label={english ? 'Next month' : 'Volgende maand'}
            disabled={monthOffset >= 3}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Day labels */}
        <div className="grid grid-cols-7 mb-1">
          {DAY_LABELS.map((d) => (
            <div key={d} className="text-center text-[10px] font-bold text-slate-400 uppercase py-1">{d}</div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-0.5">
          {grid.map((date, i) => {
            if (!date) return <div key={i} />;
            const past       = date < today;
            const available  = !past && slotsForDay(date).length > 0;
            const closed     = isPublicBookingClosed(date);
            const isSelected = selectedDate ? isSameDay(date, selectedDate) : false;
            const isToday    = isSameDay(date, today);
            return (
              <button
                key={i}
                type="button"
                onClick={() => { if (!past && available) { setSelectedDate(date); setSelectedTime(null); } }}
                disabled={past || !available}
                aria-pressed={isSelected}
                aria-label={date.toLocaleDateString(locale, { timeZone: 'UTC', dateStyle: 'full' }) + (closed ? (english ? ' · Closed' : ' · Gesloten') : '')}
                className={`
                  aspect-square flex items-center justify-center rounded-lg text-xs font-semibold transition-all
                  ${isSelected ? 'bg-blue-600 text-white shadow-sm' : ''}
                  ${!isSelected && isToday && available && !past ? 'bg-blue-100 text-blue-700 ring-1 ring-blue-300' : ''}
                  ${!isSelected && available && !past ? 'hover:bg-white hover:shadow-sm text-slate-700 cursor-pointer' : ''}
                  ${past || !available ? 'text-slate-300 cursor-not-allowed' : ''}
                `}
              >
                {date.getUTCDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Time slots */}
      <AnimatePresence>
        {selectedDate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
              {selectedDate.toLocaleDateString(locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            {timeSlots.length === 0 ? (
              <p className="text-sm text-slate-400 py-2">{english ? 'No times available on this day.' : 'Geen beschikbare tijdstippen op deze dag.'}</p>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    aria-pressed={selectedTime === slot}
                    onClick={() => setSelectedTime(slot)}
                    className={`py-2 rounded-xl text-xs font-semibold border-2 transition-all ${
                      selectedTime === slot
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selection summary */}
      <AnimatePresence>
        {selectedDate && selectedTime && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl text-sm"
          >
            <span className="text-blue-500">✓</span>
            <span className="font-semibold text-blue-800 capitalize">
              {selectedDate.toLocaleDateString(locale, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })} {english ? 'at' : 'om'} {selectedTime}
            </span>
            <span className="text-blue-500 text-xs ml-auto">{selectedType?.duration_minutes} min</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
