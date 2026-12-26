import { describe, it, expect } from "vitest";
import {
  CalendarEngine,
  GregorianCalendarConfig,
} from "../src/calendar-engine";
import { DateParts } from "../src/types";

describe("calendar engine tests", () => {
  it("should create a calendar engine instance", () => {
    expect(new CalendarEngine(GregorianCalendarConfig)).toBeInstanceOf(
      CalendarEngine
    );
    expect(CalendarEngine.Gregorian).toBeInstanceOf(CalendarEngine);
  });

  it("should format date correctly", () => {
    const calendarEngine = CalendarEngine.Gregorian;
    const date = new Date("2023-10-01T12:00:00Z");
    const formattedDate = calendarEngine.toDateParts(date.getTime());

    expect(formattedDate).toEqual({
      calendar: "gregorian",
      year: 2023,
      month: 9, // 0-based month
      date: 1,
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    } satisfies DateParts);
  });

  it("should handle invalid date gracefully", () => {
    const calendarEngine = CalendarEngine.Gregorian;
    const date = new Date("invalid-date-string");
    const formattedDate = calendarEngine.toDateParts(date.getTime());

    expect(formattedDate).toEqual({
      calendar: "gregorian",
      year: NaN,
      month: NaN,
      date: NaN,
      hour: NaN,
      minute: NaN,
      second: NaN,
      millisecond: NaN,
    } satisfies DateParts);
  });

  it("should parse date correctly", () => {
    const calendarEngine = CalendarEngine.Gregorian;
    const dateParts: DateParts = {
      calendar: "gregorian",
      year: 2023,
      month: 9, // 0-based month
      date: 1,
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    };

    const parsedDate = calendarEngine.fromDateParts(dateParts);
    const expectedDate = new Date("2023-10-01T12:00:00Z").getTime();
    expect(parsedDate).toEqual(expectedDate);
  });

  it("should handle invalid date parts gracefully", () => {
    const calendarEngine = CalendarEngine.Gregorian;
    const dateParts: DateParts = {
      calendar: "gregorian",
      year: 2023,
      month: 13, // overflow month
      date: 1,
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    };

    const parsedDate = calendarEngine.fromDateParts(dateParts);
    const expectedDate = new Date(
      Date.UTC(
        dateParts.year,
        dateParts.month,
        dateParts.date,
        dateParts.hour,
        dateParts.minute,
        dateParts.second,
        dateParts.millisecond
      )
    ).getTime();
    expect(parsedDate).toEqual(expectedDate);
  });

  it("should handle leap years correctly", () => {
    const calendarEngine = CalendarEngine.Gregorian;
    const dateParts: DateParts = {
      calendar: "gregorian",
      year: 2020, // leap year
      month: 1, // February
      date: 29,
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    };

    const parsedDate = calendarEngine.fromDateParts(dateParts);
    const expectedDate = new Date("2020-02-29T12:00:00Z").getTime();
    expect(parsedDate).toEqual(expectedDate);
  });

  it("should handle non-leap years correctly", () => {
    const calendarEngine = CalendarEngine.Gregorian;
    const dateParts: DateParts = {
      calendar: "gregorian",
      year: 2021, // non-leap year
      month: 1, // February
      date: 29, // overflow date for non-leap year
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    };

    const parsedDate = calendarEngine.fromDateParts(dateParts);
    const expectedDate = new Date("2021-03-01T12:00:00Z").getTime();
    expect(parsedDate).toEqual(expectedDate);
  });

  it("should not lose precision near the unix epoch", () => {
    for (const ts of [43974139, 52460435, -28717046, -30030769]) {
      for (const engine of [CalendarEngine.Gregorian, CalendarEngine.Ordo13]) {
        expect(engine.fromDateParts(engine.toDateParts(ts))).toBe(ts);
      }
    }
  });

  it("should convert negative years same as Date", () => {
    const calendarEngine = CalendarEngine.Gregorian;

    for (const year of [0, -1, -4, -100, -399, -400, -401, -2000]) {
      for (const month of [0, 1, 11]) {
        const expected = new Date(0).setUTCFullYear(year, month, 15);
        const dateParts: DateParts = {
          calendar: "gregorian",
          year,
          month,
          date: 15,
          hour: 0,
          minute: 0,
          second: 0,
          millisecond: 0,
        };

        expect(calendarEngine.fromDateParts(dateParts)).toBe(expected);
        expect(calendarEngine.toDateParts(expected)).toEqual(dateParts);
      }
    }
  });

  it.each([
    [0, 0, -1, -1, 12],
    [-1, 5, 1, -1, 6],
    [-1, 12, 1, 0, 0],
    [-1, 0, -1, -2, 12],
    [-2, 3, 13, -1, 3],
    [2025, 0, -1, 2024, 12],
    [2025, 12, 1, 2026, 0],
  ])(
    "should move year %i month %i by %i months",
    (year, month, months, expectedYear, expectedMonth) => {
      const calendarEngine = CalendarEngine.Ordo13;
      const timestamp = calendarEngine.fromDateParts({
        calendar: "ordo13",
        year,
        month,
        date: 5,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
      });

      expect(
        calendarEngine.toDateParts(calendarEngine.add(timestamp, { months }))
      ).toMatchObject({ year: expectedYear, month: expectedMonth, date: 5 });
    }
  );
});
