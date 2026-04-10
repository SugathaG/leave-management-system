import React, { useState } from 'react';
import { ACADEMIC_EVENTS, EVENT_TYPES, getEventsForDate, getEventsForMonth } from '../data/academicEvents';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function EventDot({ type }) {
  const meta = EVENT_TYPES[type];
  return <span className={`inline-block w-2 h-2 rounded-full ${meta?.dot || 'bg-gray-400'}`} title={meta?.label} />;
}

function EventBadge({ event }) {
  const meta = EVENT_TYPES[event.type];
  return (
    <div className={`flex items-start gap-2 px-3 py-2 rounded-lg text-xs ${meta?.badge || ''}`}>
      <span className={`w-2 h-2 rounded-full mt-0.5 shrink-0 ${meta?.dot || 'bg-gray-400'}`} />
      <span className="leading-snug font-medium">{event.label}</span>
    </div>
  );
}

export default function AcademicCalendar() {
  const today = new Date();
  const [current, setCurrent] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selected, setSelected] = useState(null); // selected date string YYYY-MM-DD

  const { year, month } = current;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthEvents = getEventsForMonth(year, month);

  const eventDatesMap = {};
  monthEvents.forEach(ev => {
    if (!eventDatesMap[ev.date]) eventDatesMap[ev.date] = [];
    eventDatesMap[ev.date].push(ev);
  });

  const prevMonth = () => setCurrent(c => {
    if (c.month === 0) return { year: c.year - 1, month: 11 };
    return { year: c.year, month: c.month - 1 };
  });
  const nextMonth = () => setCurrent(c => {
    if (c.month === 11) return { year: c.year + 1, month: 0 };
    return { year: c.year, month: c.month + 1 };
  });

  const todayStr    = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const selectedEvs = selected ? getEventsForDate(selected) : [];

  // Count events in this month by type
  const typeCounts = { holiday: 0, exam: 0, academic: 0, event: 0 };
  monthEvents.forEach(e => { if (typeCounts[e.type] !== undefined) typeCounts[e.type]++; });

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={prevMonth}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/20 hover:bg-white/30 transition-colors text-sm font-bold"
          >‹</button>
          <div className="text-center">
            <h3 className="font-bold text-base">{MONTHS[month]} {year}</h3>
            <p className="text-indigo-200 text-xs">Academic Calendar 2025-26</p>
          </div>
          <button
            onClick={nextMonth}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/20 hover:bg-white/30 transition-colors text-sm font-bold"
          >›</button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {Object.entries(EVENT_TYPES).map(([key, meta]) => (
            <span key={key} className="flex items-center gap-1 text-indigo-100">
              <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 divide-x divide-gray-100 dark:divide-gray-700 border-b border-gray-100 dark:border-gray-700">
        {[
          { key: 'holiday', icon: '🏖️', label: 'Holidays' },
          { key: 'exam',    icon: '📝', label: 'Exams' },
          { key: 'academic',icon: '📚', label: 'Academic' },
          { key: 'event',   icon: '🎉', label: 'Events' },
        ].map(s => (
          <div key={s.key} className="py-2 text-center">
            <p className="text-sm font-bold text-gray-800 dark:text-white">{typeCounts[s.key]}</p>
            <p className="text-xs text-gray-400">{s.icon} {s.label}</p>
          </div>
        ))}
      </div>

      <div className="p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 mb-2">
          {DAYS.map(d => (
            <div key={d} className={`text-center text-xs font-semibold py-1 ${d === 'Sun' ? 'text-red-400' : d === 'Sat' ? 'text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-px">
          {/* Empty cells before first day */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="h-10 sm:h-12" />
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day     = i + 1;
            const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const evs     = eventDatesMap[dateStr] || [];
            const isToday = dateStr === todayStr;
            const isSel   = dateStr === selected;
            const dow     = new Date(year, month, day).getDay();
            const isSun   = dow === 0;
            const isSat   = dow === 6;

            // Priority colour for the cell
            const hasHoliday  = evs.some(e => e.type === 'holiday');
            const hasExam     = evs.some(e => e.type === 'exam');
            const hasEvent    = evs.some(e => e.type === 'event');
            const hasAcademic = evs.some(e => e.type === 'academic');

            let cellBg = '';
            if (hasHoliday)  cellBg = 'bg-red-50 dark:bg-red-900/20';
            else if (hasExam) cellBg = 'bg-amber-50 dark:bg-amber-900/20';
            else if (hasEvent) cellBg = 'bg-emerald-50 dark:bg-emerald-900/20';
            else if (hasAcademic) cellBg = 'bg-indigo-50 dark:bg-indigo-900/20';

            return (
              <button
                key={dateStr}
                onClick={() => setSelected(isSel ? null : dateStr)}
                className={`
                  relative flex flex-col items-center justify-start pt-1 h-10 sm:h-14 rounded-lg text-xs transition-all duration-150 cursor-pointer
                  ${cellBg}
                  ${isToday  ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-gray-900' : ''}
                  ${isSel    ? 'ring-2 ring-purple-500 ring-offset-1 dark:ring-offset-gray-900' : ''}
                  ${isSun    ? 'text-red-500 dark:text-red-400' : isSat ? 'text-blue-500 dark:text-blue-400' : 'text-gray-700 dark:text-gray-200'}
                  hover:bg-indigo-100 dark:hover:bg-indigo-900/30
                `}
              >
                <span className={`font-semibold leading-tight ${isToday ? 'bg-indigo-600 text-white w-5 h-5 flex items-center justify-center rounded-full text-xs' : ''}`}>
                  {day}
                </span>
                {/* Event dots */}
                <div className="flex gap-0.5 mt-0.5 flex-wrap justify-center px-0.5">
                  {evs.slice(0, 3).map((ev, idx) => (
                    <EventDot key={idx} type={ev.type} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected day detail */}
        {selected && (
          <div className="mt-4 space-y-2 animate-fade-in">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                📅 {new Date(selected + 'T00:00:00').toDateString()}
              </h4>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg leading-none">×</button>
            </div>
            {selectedEvs.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-600 italic px-3 py-2">No academic events on this day.</p>
            ) : (
              selectedEvs.map((ev, idx) => <EventBadge key={idx} event={ev} />)
            )}
          </div>
        )}

        {/* Upcoming events this month */}
        {!selected && monthEvents.length > 0 && (
          <div className="mt-4 border-t border-gray-100 dark:border-gray-700 pt-3">
            <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
              Upcoming Events This Month
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {monthEvents
                .filter(ev => new Date(ev.date + 'T00:00:00') >= new Date(todayStr + 'T00:00:00'))
                .slice(0, 8)
                .map((ev, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap font-mono pt-0.5">
                      {new Date(ev.date + 'T00:00:00').toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}
                    </span>
                    <EventBadge event={ev} />
                  </div>
                ))}
              {monthEvents.filter(ev => new Date(ev.date + 'T00:00:00') >= new Date(todayStr + 'T00:00:00')).length === 0 && (
                <p className="text-xs text-gray-400 italic">No upcoming events this month.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
