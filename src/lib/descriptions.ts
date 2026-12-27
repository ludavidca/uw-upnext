// Display-only tidy-up for event descriptions. Events are re-anchored to the current weeks (see dates.ts),
// so a caption's original calendar date ("on Feb 13th") no longer matches the date we show. Weekdays do
// survive the shift, so "on Tuesday, Feb 13th" keeps "on Tuesday". Only "on <date>" and "<weekday>, <date>"
// phrases are touched; ranges ("April 6th and 7th", "Oct 12-13") and deadlines ("before March 1st") are left
// as written, because removing them would break the sentence.
const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?";
const DATE = `${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+20\\d\\d\\b)?`;
const WEEKDAY = "(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day";
const NOT_RANGE = "(?!\\s*(?:-|–|to\\b|through\\b|and\\s+\\d|&\\s*\\d))";

const WITH_WEEKDAY = new RegExp(`\\b(${WEEKDAY}),?\\s+${DATE}${NOT_RANGE}`, "g");
const ON_DATE = new RegExp(`\\s+on\\s+${DATE}${NOT_RANGE}`, "g");

/** The description without its original-year calendar dates. */
export function withoutOldDates(text: string): string {
  return text.replace(WITH_WEEKDAY, "$1").replace(ON_DATE, "");
}
