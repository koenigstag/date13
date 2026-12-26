import utils from '.';

export function getReplacersFromDate (date: Date) {
  const padStart_2_0 = (val: any) => utils.pad(val, 'start', 2, '0');
  const padStart_3_0 = (val: any) => utils.pad(val, 'start', 3, '0');

  const replacers = {
    yyyy () {
      return formatIsoYear(date.getUTCFullYear());
    },
    YYYY () {
      return this.yyyy();
    },
    MM () {
      return padStart_2_0(this.M());
    },
    M () {
      return date.getUTCMonth() + 1;
    },
    dd () {
      return padStart_2_0(this.d());
    },
    d () {
      return date.getUTCDate();
    },
    hh () {
      return padStart_2_0(this.h());
    },
    h () {
      return utils.get12HourFormat(date.getUTCHours()).hours12;
    },
    aa () {
      return this.a();
    },
    a () {
      return utils.get12HourFormat(date.getUTCHours()).period.toLowerCase();
    },
    AA () {
      return this.A();
    },
    A () {
      return this.a().toUpperCase();
    },

    HH () {
      return padStart_2_0(this.H());
    },
    H () {
      return date.getUTCHours();
    },
    mm () {
      return padStart_2_0(this.m());
    },
    m () {
      return date.getUTCMinutes();
    },
    ss () {
      return padStart_2_0(this.s());
    },
    s () {
      return date.getUTCSeconds();
    },

    milis () {
      return date.getUTCMilliseconds();
    },
    SSS () {
      return padStart_3_0(this.milis());
    },
    SS () {
      return padStart_2_0(Math.floor(this.milis() / 10));
    },
    S () {
      return Math.floor(this.milis() / 100);
    },
  };

  return replacers;
}

/** 4 digits, or a sign and 6 digits for years outside of 0-9999, same as in Date */
function formatIsoYear (year: number): string {
  if (year >= 0 && year <= 9999) {
    return utils.pad(year, 'start', 4, '0');
  }

  const sign = year < 0 ? '-' : '+';

  return sign + utils.pad(Math.abs(year), 'start', 6, '0');
}

export function formatDate (date: Date, format: string) {
  const replacers = getReplacersFromDate(date);

  const transformed = replaceTokens(format, replacers);

  return transformed;
}

export function replaceTokens (
  format: string,
  replacers: Record<string, () => string | number>
) {
  const tokens = Object.keys(replacers).sort((a, b) => b.length - a.length);

  let result = '';
  let i = 0;

  while (i < format.length) {
    let matched = false;

    for (const token of tokens) {
      if (format.startsWith(token, i)) {
        const value = String(replacers[token].bind(replacers)());
        result += value;
        i += token.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      result += format[i];
      i += 1;
    }
  }

  return result;
}
