export const currentMonth = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; };
export const shiftMonth = (month, delta) => { const [year, number] = month.split('-').map(Number); const next = new Date(Date.UTC(year, number - 1 + delta, 1)); return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`; };
export const monthLabel = month => new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const calendarCells = data => [...Array(new Date(`${data.month}-01T12:00:00Z`).getUTCDay()).fill(null), ...data.days];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];


export const calendarDayLabel = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
export const initialCalendarDate = data => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: data.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = type => parts.find(item => item.type === type)?.value;
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  return data.days.some(day => day.date === today) ? today : data.days[0]?.date || '';
};
export const bookedRangeLabel = (range, timezone, selectedDate) => {
  const format = value => new Date(value).toLocaleTimeString('en-US', { timeZone: timezone, hour: 'numeric', minute: '2-digit' });
  const nextDay = range.end_time.slice(0, 10) !== selectedDate;
  return `${format(range.start_time)}–${format(range.end_time)}${nextDay ? ' (next day)' : ''}`;
};

export const bookedSpacesLabel = range => range.spaces?.length ? range.spaces.map(space => space.name).join(' + ') : range.scope === 'entire_venue' ? 'Entire venue' : range.scope === 'unspecified' ? 'Space details unavailable' : range.scope === 'service' ? 'Service booking' : 'Space details not provided';
export const bookedRangeKey = range => `${range.start_time}:${range.end_time}:${range.scope || ''}:${(range.spaces || []).map(space => space.id).join(',')}`;
