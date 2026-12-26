import { describe, it, expect } from 'vitest';
import { Date13, Date13TimeFormat } from '../src';
import { formatDate } from '../src/utils/format';

describe('Date13', () => {
  /* positive test cases */
  it('should Date.now eq to Date13.now', () => {
    const d_now = Date.now();
    const d13_now = Date13.now();

    expect(d13_now).toBe(d_now);
  });

  // from timestamp
  it('should convert 0 to unix epoch time', () => {
    const d = new Date13(0);
    expect(d.toISOString()).toBe('1970-01-01T00:00:00.000Z');
  });

  it('should convert milis to correct unix time', () => {
    const d = new Date13(3 * 60 * 60 * 1000);
    expect(d.getTime()).toBe(3 * 60 * 60 * 1000);
    expect(d.toISOString()).toBe('1970-01-01T03:00:00.000Z');
  });

  // TODO refactor
  it('should convert timestamp to Date13', () => {
    const d = new Date13(1743638400000);
    expect(d.toISOString()).toBe('2025-04-09T00:00:00.000Z');
  });

  // from date parts
  it('should convert year and month to Date13', () => {
    const d = new Date13(2025, 2);

    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(1);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  it('should convert year and month to Date13', () => {
    const d = new Date13(2025, 2);
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(1);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  it('should convert 2025-02-27 to Date13', () => {
    const d = new Date13(2025, 2, 27);
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(27);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  it('should correctly overflow 29th day', () => {
    const d = new Date13(2025, 2, 29);
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(3);
    expect(d.getDate()).toBe(1);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  it('should oveflow to 13th month after Dec 31', () => {
    const d = new Date13(2025, 11, 31);
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(12);
    expect(d.getDate()).toBe(3);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  // from string
  it.each([
    '2024-01-01T00:00:00.000Z',
    '2024-05-10T12:34:56.789Z',
    '2024-12-28T23:59:59.999Z',
    '2024-13-01T00:00:00.000Z',
    '2024-13-30T00:00:00.000Z',
  ])('should parse %s to the same date', (iso) => {
    expect(new Date13(iso).toISOString()).toBe(iso);
    expect(new Date13(Date13.parse(iso)).toISOString()).toBe(iso);
    expect(Date13.fromDate13ISOString(iso).toISOString()).toBe(iso);
  });

  it('should parse first and last day of the year to correct unix time', () => {
    expect(Date13.parse('2024-01-01T00:00:00Z')).toBe(Date.UTC(2024, 0, 1));
    expect(Date13.parse('2024-13-30T00:00:00Z')).toBe(Date.UTC(2024, 11, 31));
    expect(Date13.parse('2025-13-29T00:00:00Z')).toBe(Date.UTC(2025, 11, 31));
  });

  it('should parse fraction of a second', () => {
    expect(new Date13('2024-05-10T00:00:00.5Z').getUTCMilliseconds()).toBe(500);
    expect(new Date13('2024-05-10T00:00:00.005Z').getUTCMilliseconds()).toBe(5);
  });

  // formatting
  it.each([
    [0, '000'],
    [5, '005'],
    [50, '050'],
    [500, '500'],
  ])('should format %i milliseconds as .%s', (ms, expected) => {
    const d = new Date13(ms);
    expect(d.toISOString()).toBe(`1970-01-01T00:00:00.${expected}Z`);
    expect(new Date13(d.toISOString()).getTime()).toBe(ms);
  });

  it('should format hundredths of a second', () => {
    expect(formatDate(new Date(50), 'SS')).toBe('05');
    expect(formatDate(new Date(500), 'SS')).toBe('50');
  });

  it('should count 13th month to the 4th quarter', () => {
    const quarters = Array.from({ length: 13 }, (_, month) =>
      new Date13(Date13.UTC(2025, month, 1)).getQuarter()
    );
    expect(quarters).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4]);
  });

  it('should return true from isValid only for valid date', () => {
    expect(new Date13(0).isValid()).toBe(true);
    expect(new Date13(2025, 12, 1).isValid()).toBe(true);
    expect(new Date13(NaN).isValid()).toBe(false);
    expect(new Date13('not a date').isValid()).toBe(false);
  });

  /* negative test cases */
  it('should display NaN as Invalid Date', () => {
    const d = new Date13(NaN);
    expect(d.toString()).toBe('Invalid Date');
    expect(d.toDateString()).toBe('Invalid Date');
    expect(d.toTimeString()).toBe('Invalid Date');
    expect(d.toUTCString()).toBe('Invalid Date');
    expect(d.toLocaleString()).toBe('Invalid Date');
    expect(d.toLocaleDateString()).toBe('Invalid Date');
    expect(d.toLocaleTimeString()).toBe('Invalid Date');
  });
});

describe('Date13TimeFormat', () => {
  const getPart = (
    parts: Intl.DateTimeFormatPart[],
    type: Intl.DateTimeFormatPartTypes
  ) => parts.find((part) => part.type === type)?.value;

  it.each([
    [0, '12', 'AM'],
    [9, '9', 'AM'],
    [12, '12', 'PM'],
    [15, '3', 'PM'],
  ])('should format %i:00 in 12-hour format', (hour, hour12, dayPeriod) => {
    const d = new Date13(Date13.UTC(2025, 12, 5, hour));
    const parts = new Date13TimeFormat('en', {
      hour: 'numeric',
      hour12: true,
      timeZone: 'UTC',
    }).formatToParts(d);

    expect(getPart(parts, 'hour')).toBe(hour12);
    expect(getPart(parts, 'dayPeriod')).toBe(dayPeriod);
  });

  it('should not add day period in 24-hour format', () => {
    const d = new Date13(Date13.UTC(2025, 12, 5, 15));
    const parts = new Date13TimeFormat('en', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'UTC',
    }).formatToParts(d);

    expect(getPart(parts, 'hour')).toBe('15');
    expect(getPart(parts, 'dayPeriod')).toBeUndefined();
  });

  it('should separate year and hour', () => {
    const d = new Date13(Date13.UTC(2025, 12, 5, 15));
    const text = new Date13TimeFormat('en', {
      year: 'numeric',
      hour: 'numeric',
      hour12: false,
      timeZone: 'UTC',
    }).format(d as unknown as Date);

    expect(text).toBe('2025 15');
  });

  it.each([
    [{ hour: 'numeric', minute: '2-digit', hour12: true }, '3:04 PM'],
    [{ hour: 'numeric', hour12: true }, '3 PM'],
    [{ hour: '2-digit', minute: '2-digit', hour12: false }, '15:04'],
    [
      { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false },
      '15:04:05',
    ],
    [{ minute: '2-digit', second: '2-digit' }, '04:05'],
  ] as [Intl.DateTimeFormatOptions, string][])(
    'should separate time parts with colon %j',
    (options, expected) => {
      const d = new Date13(Date13.UTC(2025, 12, 5, 15, 4, 5));
      const text = new Date13TimeFormat('en', {
        ...options,
        timeZone: 'UTC',
      }).format(d as unknown as Date);

      expect(text).toBe(expected);
    }
  );

  it('should not print objects in toString', () => {
    expect(new Date13(0).toString()).not.toContain('[object');
  });

  it.each([
    ['numeric', '13'],
    ['2-digit', '13'],
    ['long', 'Lunary'],
    ['short', 'Lun'],
  ] as const)('should format 13th month as %s', (month, expected) => {
    const d = new Date13(Date13.UTC(2025, 12, 5));
    const parts = new Date13TimeFormat('en', { month }).formatToParts(d);

    expect(getPart(parts, 'month')).toBe(expected);
  });
});
