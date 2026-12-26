import constants from "./constants";
import utils from "./utils";
import Date13Dictionary from "./intl/dictionary";
import { CalendarEngine } from "./calendar-engine";

export interface Date13RangeFormatPart {
  type: Intl.DateTimeFormatPartTypes;
  value: string;
  source: "startRange" | "endRange" | "shared";
}

export class Date13TimeFormat {
  private locale: string;
  private options: Intl.DateTimeFormatOptions;

  constructor(
    locale: string | readonly string[] = "en",
    options: Intl.DateTimeFormatOptions = {}
  ) {
    const canonicalLocales = Intl.getCanonicalLocales(locale);

    this.locale = canonicalLocales[0] || "en";
    this.options = options;
  }

  /* prototype */

  public resolvedOptions(): Intl.ResolvedDateTimeFormatOptions {
    const options = Intl.DateTimeFormat(
      this.locale,
      this.options
    ).resolvedOptions();

    return {
      ...options,
      calendar: constants.date13CalendarName,
    };
  }

  public format(date: Date): string {
    this.validateDateParam(date);

    if (date instanceof Date) {
      return Intl.DateTimeFormat(this.locale, this.options).format(date);
    }

    const text = this.formatToParts(date)
      .map((part) => part.value)
      .join("");

    const formattedRTL = Date13Dictionary.applyTextDirection({
      text,
      locale: this.locale,
    });

    return formattedRTL;
  }

  public formatRange(start: Date, end: Date): string {
    this.validateDateParam(start);
    this.validateDateParam(end);

    const text = this.formatRangeToParts(start, end)
      .map((part) => part.value)
      .join("");

    const formattedRTL = Date13Dictionary.applyTextDirection({
      text,
      locale: this.locale,
    });

    return formattedRTL;
  }

  public formatToParts(dateParam: Date | { getTime(): number }): Intl.DateTimeFormatPart[] {
    this.validateDateParam(dateParam);

    if (dateParam instanceof Date) {
      return Intl.DateTimeFormat(this.locale, this.options).formatToParts(
        dateParam
      );
    }

    const opts = this.resolvedOptions();
    const parts: Intl.DateTimeFormatPart[] = [];

    const { year, month, date, hour, minute, second } =
      CalendarEngine.Ordo13.toDateParts(
        Date13TimeFormat.getZonedTimestamp(dateParam.getTime(), opts.timeZone)
      );

    const locale = this.locale;
    const useGenitive = Date13TimeFormat.isGenitiveOrder(opts);

    const pushLiteral = (val: string = " ") =>
      parts.push({ type: "literal", value: val });

    const timeParts: Intl.DateTimeFormatPart[] = [];
    const pushTimePart = (
      type: Intl.DateTimeFormatPartTypes,
      value: string
    ) => {
      if (timeParts.length > 0) {
        timeParts.push({ type: "literal", value: ":" });
      }
      timeParts.push({ type, value });
    };

    // TODO opts.era, opts.numberingSystem, opts.timeZoneName

    // weekday
    if (opts.weekday) {
      const weekday = new Intl.DateTimeFormat(locale, {
        weekday: opts.weekday as Intl.DateTimeFormatOptions["weekday"],
        timeZone: opts.timeZone,
      }).format(new Date(dateParam.getTime()));
      parts.push({ type: "weekday", value: weekday });
      pushLiteral();
    }

    // day
    if (opts.day) {
      const dayStr =
        opts.day === "2-digit"
          ? utils.pad(date, "start", 2, "0")
          : String(date);
      parts.push({ type: "day", value: dayStr });
      pushLiteral();
    }

    // month
    if (opts.month) {
      const monthNames = Date13TimeFormat.getMonthNames(
        locale,
        opts.month as Intl.DateTimeFormatOptions["month"],
        useGenitive
      );
      const monthValue = monthNames[month];
      parts.push({ type: "month", value: monthValue });
      pushLiteral();
    }

    // year
    if (opts.year) {
      const yearStr =
        opts.year === "2-digit" ? String(year).slice(-2) : String(year);
      parts.push({ type: "year", value: yearStr });
      pushLiteral();
    }

    // hour
    if (opts.hour) {
      const hourVal = opts.hour12
        ? utils.get12HourFormat(hour).hours12
        : hour;

      const hourStr =
        opts.hour === "2-digit"
          ? utils.pad(hourVal, "start", 2, "0")
          : String(hourVal);
      pushTimePart("hour", hourStr);
    }

    // minute
    if (opts.minute) {
      const minuteStr =
        opts.minute === "2-digit"
          ? utils.pad(minute, "start", 2, "0")
          : String(minute);
      pushTimePart("minute", minuteStr);
    }

    // second
    if (opts.second) {
      const secondStr =
        opts.second === "2-digit"
          ? utils.pad(second, "start", 2, "0")
          : String(second);
      pushTimePart("second", secondStr);
    }

    if (timeParts.length > 0) {
      parts.push(...timeParts);
      pushLiteral();
    }

    // day period
    if (opts.hour && opts.hour12) {
      parts.push({
        type: "dayPeriod",
        value: Date13TimeFormat.getDayPeriod(locale, hour),
      });
    }

    // remove last space
    if (utils.arrayAt(parts, -1)?.type === "literal") {
      parts.pop();
    }

    return parts;
  }

  public formatRangeToParts(start: Date, end: Date): Date13RangeFormatPart[] {
    const startParts = this.formatToParts(start);
    const endParts = this.formatToParts(end);

    const withSource = (
      parts: Intl.DateTimeFormatPart[],
      source: Date13RangeFormatPart["source"]
    ): Date13RangeFormatPart[] => parts.map((part) => ({ ...part, source }));

    if (Date13TimeFormat.isSameParts(startParts, endParts)) {
      return withSource(startParts, "shared");
    }

    // only the whole date can be shared: "5 January 10:05 – 10:30",
    // otherwise the range is ambiguous: "5 January 2025 – 2026", "10:05 – 30"
    const startDate = Date13TimeFormat.getPartsBeforeTime(startParts);
    const endDate = Date13TimeFormat.getPartsBeforeTime(endParts);
    const sharedLength = Date13TimeFormat.isSameParts(startDate, endDate)
      ? startDate.length
      : 0;

    return [
      ...withSource(startParts.slice(0, sharedLength), "shared"),
      ...withSource(startParts.slice(sharedLength), "startRange"),
      { type: "literal", value: " – ", source: "shared" },
      ...withSource(endParts.slice(sharedLength), "endRange"),
    ];
  }

  /* static */

  public static supportedLocalesOf(locales: string | string[]): string[] {
    const available = Date13Dictionary.getSupportedLocales();
    const inputLocales = Array.isArray(locales) ? locales : [locales];

    return inputLocales.filter((loc) => {
      const lower = loc.toLowerCase();
      return (
        available.includes(lower) || // full match
        available.includes(lower.split("-")[0]) // base locale match
      );
    });
  }

  private static isSameParts(
    a: Intl.DateTimeFormatPart[],
    b: Intl.DateTimeFormatPart[]
  ): boolean {
    return (
      a.length === b.length &&
      a.every(
        (part, i) => part.type === b[i].type && part.value === b[i].value
      )
    );
  }

  private static getPartsBeforeTime(
    parts: Intl.DateTimeFormatPart[]
  ): Intl.DateTimeFormatPart[] {
    const timeIndex = parts.findIndex((part) =>
      ["hour", "minute", "second", "dayPeriod"].includes(part.type)
    );

    return timeIndex === -1 ? parts : parts.slice(0, timeIndex);
  }

  private static isGenitiveOrder(
    format: Intl.ResolvedDateTimeFormatOptions
  ): boolean {
    if (!format.day || !format.month) return false;

    const testDate = new Date(2025, 0, 5);
    const parts = new Intl.DateTimeFormat(format.locale, {
      day: format.day as Intl.DateTimeFormatOptions["day"],
      month: format.month as Intl.DateTimeFormatOptions["day"],
    }).formatToParts(testDate);

    const dayIndex = parts.findIndex((p) => p.type === "day");
    const monthIndex = parts.findIndex((p) => p.type === "month");

    // day before month → genitive
    return dayIndex < monthIndex;
  }

  /**
   * Shifts timestamp, so its UTC date parts are equal to the date parts in the time zone.
   * Milliseconds are dropped, because they are not formatted.
   */
  private static getZonedTimestamp(
    timestampMs: number,
    timeZone: string
  ): number {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
      timeZone,
      era: "short",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    }).formatToParts(new Date(timestampMs));

    const getValue = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? "";
    const getNumber = (type: Intl.DateTimeFormatPartTypes) =>
      Number(getValue(type));

    // 1 BC is the year 0
    const year =
      getValue("era") === "BC" ? 1 - getNumber("year") : getNumber("year");

    const zoned = new Date(0);
    zoned.setUTCFullYear(year, getNumber("month") - 1, getNumber("day"));

    return zoned.setUTCHours(
      getNumber("hour") % 24, // midnight can be formatted as 24
      getNumber("minute"),
      getNumber("second")
    );
  }

  private static getDayPeriod(locale: string, hour: number): string {
    const dayPeriod = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      hour12: true,
      timeZone: "UTC",
    })
      .formatToParts(new Date(Date.UTC(constants.unixEpochYear, 0, 1, hour)))
      .find((part) => part.type === "dayPeriod");

    return dayPeriod?.value ?? utils.get12HourFormat(hour).period;
  }

  private static getMonthNames(
    locale: string,
    format: Intl.DateTimeFormatOptions["month"] = "long",
    isGenitive?: boolean
  ): string[] {
    const monthNames = utils.calculateMonthNames(locale, format, isGenitive);

    monthNames.push(this.getMonth13Name(locale, format, isGenitive));

    return monthNames;
  }

  private static getMonth13Name(
    locale: string,
    format: Intl.DateTimeFormatOptions["month"] = "long",
    isGenitive?: boolean
  ): string {
    const localeConfig = Date13Dictionary.getMonth13Locale(locale);

    const digit = constants.monthsInYear13;

    if (format === "short") {
      return localeConfig.short;
    } else if (format === "narrow") {
      return localeConfig.narrow;
    } else if (format === "numeric") {
      return String(digit);
    } else if (format === "2-digit") {
      return utils.pad(digit, "start", 2, "0");
    }

    return isGenitive ? localeConfig.genitive : localeConfig.long;
  }

  private validateDateParam(date: any): void {
    if (
      (!!date && typeof date !== "object") ||
      typeof date.getTime !== "function"
    ) {
      throw new TypeError("Argument must be a Date type");
    }
  }
}

(Intl as any).Date13TimeFormat = Date13TimeFormat;
