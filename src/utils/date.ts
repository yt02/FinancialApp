import { MONTH_NAMES } from "../constants/categories";

export function getCurrentDateISO() {
  return new Date().toISOString().slice(0, 10);
}

export function getMonthKey(dateString: string) {
  return dateString.slice(0, 7);
}

export function formatMonthLabel(month: string) {
  const [year, monthPart] = month.split("-");
  const monthIndex = Number(monthPart) - 1;
  return `${MONTH_NAMES[monthIndex] ?? monthPart} ${year}`;
}

export function compareMonthAsc(left: string, right: string) {
  return left.localeCompare(right);
}

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysISO(dateString: string, days: number) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function getWeekKey(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  const weekday = date.getDay();
  const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
  date.setDate(date.getDate() + diffToMonday);
  return toIsoDate(date);
}

export function getCurrentWeekKey() {
  return getWeekKey(getCurrentDateISO());
}

export function formatWeekLabel(weekKey: string) {
  const end = addDaysISO(weekKey, 6);
  const [, startMonth, startDay] = weekKey.split("-");
  const [, endMonth, endDay] = end.split("-");
  const startMonthLabel = MONTH_NAMES[Number(startMonth) - 1]?.slice(0, 3) ?? startMonth;
  const endMonthLabel = MONTH_NAMES[Number(endMonth) - 1]?.slice(0, 3) ?? endMonth;

  if (startMonth === endMonth) {
    return `${startMonthLabel} ${Number(startDay)}-${Number(endDay)}`;
  }
  return `${startMonthLabel} ${Number(startDay)} - ${endMonthLabel} ${Number(endDay)}`;
}

export function getWeekdayShortLabel(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()];
}
