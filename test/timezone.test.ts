import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { Date13, Date13TimeFormat } from '../src';

const zones = [
  'UTC',
  'Europe/Kiev', // GMT+2 / GMT+3
  'America/New_York', // GMT-5 / GMT-4
  'Asia/Kolkata', // GMT+5:30, no DST
];

// one timestamp in winter and one in summer
const timestamps = [
  Date.UTC(2026, 0, 15, 10, 20, 30, 45),
  Date.UTC(2026, 6, 15, 22, 20, 30, 45),
];

describe.each(zones)('Date13 local time in %s', (timeZone) => {
  beforeAll(() => {
    vi.stubEnv('TZ', timeZone);
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('should run in the requested time zone', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(
      new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone
    );
  });

  it.each(timestamps)('should have the same local time as Date at %i', (ts) => {
    const d13 = new Date13(ts);
    const date = new Date(ts);

    expect(d13.getTimezoneOffset()).toBe(date.getTimezoneOffset());
    expect(d13.getHours()).toBe(date.getHours());
    expect(d13.getMinutes()).toBe(date.getMinutes());
    expect(d13.getDay()).toBe(date.getDay());
  });

  it('should create date from local date parts', () => {
    // each month of the year, so both winter and summer time are covered
    for (let month = 0; month < 13; month++) {
      const d13 = new Date13(2026, month, 5, 12, 30);

      expect(d13.getMonth()).toBe(month);
      expect(d13.getDate()).toBe(5);
      expect(d13.getHours()).toBe(12);
      expect(d13.getMinutes()).toBe(30);
      expect(new Date(d13.getTime()).getHours()).toBe(12);
    }
  });

  it.each(timestamps)('should not move %i when set to its own parts', (ts) => {
    const d13 = new Date13(ts);

    expect(d13.setDate(d13.getDate())).toBe(ts);
    expect(d13.setMonth(d13.getMonth())).toBe(ts);
    expect(d13.setFullYear(d13.getFullYear())).toBe(ts);
    expect(d13.setHours(d13.getHours())).toBe(ts);
    expect(d13.setMinutes(d13.getMinutes())).toBe(ts);
    expect(d13.setSeconds(d13.getSeconds())).toBe(ts);
    expect(d13.setMilliseconds(d13.getMilliseconds())).toBe(ts);
  });

  it.each(timestamps)('should set local time same as Date at %i', (ts) => {
    expect(new Date13(ts).setHours(3, 4, 5, 6)).toBe(
      new Date(ts).setHours(3, 4, 5, 6)
    );
    expect(new Date13(ts).setUTCHours(3, 4, 5, 6)).toBe(
      new Date(ts).setUTCHours(3, 4, 5, 6)
    );
  });

  it('should keep local hour when date moves over DST change', () => {
    const d13 = new Date13(2026, 0, 10, 12);
    d13.setMonth(6);

    expect(d13.getMonth()).toBe(6);
    expect(d13.getDate()).toBe(10);
    expect(d13.getHours()).toBe(12);
  });

  it('should parse string without Z as local time', () => {
    // the first 28 days of January are the same in both calendars
    expect(Date13.parse('2026-01-15T12:00:00')).toBe(
      Date.parse('2026-01-15T12:00:00')
    );
    expect(Date13.parse('2026-07-10T12:00:00')).toBe(
      new Date13(2026, 6, 10, 12).getTime()
    );
  });

  it('should parse string with Z and date-only string as UTC', () => {
    expect(Date13.parse('2026-01-15T12:00:00Z')).toBe(
      Date.UTC(2026, 0, 15, 12)
    );
    expect(Date13.parse('2026-01-15')).toBe(Date.parse('2026-01-15'));
  });
});

describe('Date13 formatting in time zone', () => {
  // Sunday 01:05:07 in Kiev, but still Saturday in UTC
  const ts = Date.UTC(2026, 11, 26, 23, 5, 7);

  const format = (date: Date13, options: Intl.DateTimeFormatOptions) =>
    new Date13TimeFormat('en', options).format(date as unknown as Date);

  const fullOptions: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  };

  beforeAll(() => {
    vi.stubEnv('TZ', 'Europe/Kiev');
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('should use local time in string methods', () => {
    const d = new Date13(ts);

    expect(d.toString()).toBe('Sun 25 Lunary 2026 01:05:07 AM');
    expect(d.toLocaleString('en', fullOptions)).toBe(d.toString());
    expect(d.toLocaleDateString('ru')).toBe('25 Лунария 2026');
  });

  it.each([
    ['UTC', 'Sat 24 Lunary 2026 11:05:07 PM'],
    ['America/New_York', 'Sat 24 Lunary 2026 06:05:07 PM'],
    ['Asia/Kolkata', 'Sun 25 Lunary 2026 04:35:07 AM'],
  ])('should use %s from options', (timeZone, expected) => {
    expect(format(new Date13(ts), { ...fullOptions, timeZone })).toBe(expected);
  });

  it('should use summer time', () => {
    const d = new Date13(Date.UTC(2026, 6, 1, 10));

    expect(format(d, { hour: 'numeric', hour12: false })).toBe('13');
  });

  it('should move to the next year in local time', () => {
    const d = new Date13(Date.UTC(2026, 11, 31, 23));

    expect(d.toLocaleDateString('en')).toBe('1 January 2027');
  });

  it('should format midnight and dates before the common era', () => {
    const d = new Date13(new Date(0).setUTCFullYear(-1, 0, 5));

    expect(
      format(d, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'UTC',
      })
    ).toBe('5 January -1 00:00');
  });
});

describe('Date13 at DST change', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', 'Europe/Kiev');
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  // clocks go 03:00 -> 04:00 on March 29 and 04:00 -> 03:00 on October 25
  it.each([
    ['skipped', Date.UTC(2026, 2, 29)],
    ['repeated', Date.UTC(2026, 9, 25)],
  ])('should resolve %s hour same as Date', (_, day) => {
    for (let hour = 0; hour < 6; hour++) {
      const ts = day + 12 * 60 * 60 * 1000;

      expect(new Date13(ts).setHours(hour, 30)).toBe(
        new Date(ts).setHours(hour, 30)
      );
    }
  });
});
