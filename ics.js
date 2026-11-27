/* Calendar helpers: builds standards-compliant .ics files (with reminders) and Google Calendar links.
   Works in the browser (window.BLICS) and in Node (require) so it can be unit-tested. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BLICS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const pad = (n) => String(n).padStart(2, '0');

  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');

  // RFC 5545: lines should be folded at 75 octets; continuation lines start with a space.
  function fold(line) {
    if (line.length <= 74) return line;
    const parts = [line.slice(0, 74)];
    for (let i = 74; i < line.length; i += 73) parts.push(' ' + line.slice(i, i + 73));
    return parts.join('\r\n');
  }

  const compactDate = (d) => d.replace(/-/g, '');
  const compactTime = (t) => t.replace(':', '') + '00';

  function addDays(dateStr, n) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + n));
    return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
  }

  function addMinutes(time, minutes) {
    const [h, m] = time.split(':').map(Number);
    const total = Math.min(23 * 60 + 59, h * 60 + m + minutes);
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  }

  function stamp() {
    const n = new Date();
    return `${n.getUTCFullYear()}${pad(n.getUTCMonth() + 1)}${pad(n.getUTCDate())}T${pad(n.getUTCHours())}${pad(n.getUTCMinutes())}${pad(n.getUTCSeconds())}Z`;
  }

  function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(16);
  }

  /** ev: { title, date:'YYYY-MM-DD', start_time?:'HH:MM', end_time?:'HH:MM', location?, notes? } */
  function buildEvent(ev) {
    const timed = Boolean(ev.start_time);
    const lines = ['BEGIN:VEVENT', `UID:${hash(`${ev.title}|${ev.date}|${ev.start_time || ''}`)}@bridgeline`, `DTSTAMP:${stamp()}`];
    if (timed) {
      const end = ev.end_time || addMinutes(ev.start_time, 60);
      lines.push(`DTSTART:${compactDate(ev.date)}T${compactTime(ev.start_time)}`, `DTEND:${compactDate(ev.date)}T${compactTime(end)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate(ev.date)}`, `DTEND;VALUE=DATE:${compactDate(addDays(ev.date, 1))}`);
    }
    lines.push(`SUMMARY:${esc(ev.title)}`);
    if (ev.location) lines.push(`LOCATION:${esc(ev.location)}`);
    if (ev.notes) lines.push(`DESCRIPTION:${esc(ev.notes)}`);
    // Reminders: timed events 1 day and 1 hour before; all-day events 9am the day before and 9am that day.
    const alarms = timed ? ['-P1D', '-PT1H'] : ['-PT15H', 'PT9H'];
    for (const trigger of alarms) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(ev.title)}`, `TRIGGER:${trigger}`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
    return lines;
  }

  function build(events, opts) {
    const name = (opts && opts.name) || 'Bridgeline';
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${name}//School notices//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(name)}`];
    for (const ev of events) if (ev && ev.title && ev.date) lines.push(...buildEvent(ev));
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  function googleUrl(ev) {
    let dates;
    if (ev.start_time) {
      const end = ev.end_time || addMinutes(ev.start_time, 60);
      dates = `${compactDate(ev.date)}T${compactTime(ev.start_time)}/${compactDate(ev.date)}T${compactTime(end)}`;
    } else {
      dates = `${compactDate(ev.date)}/${compactDate(addDays(ev.date, 1))}`;
    }
    const q = new URLSearchParams({ action: 'TEMPLATE', text: ev.title, dates, details: ev.notes || '', location: ev.location || '' });
    return `https://calendar.google.com/calendar/render?${q.toString()}`;
  }

  return { build, buildEvent, googleUrl, addDays, addMinutes, fold, esc };
});
