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
