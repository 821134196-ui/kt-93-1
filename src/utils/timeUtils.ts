import dayjs from 'dayjs';
import { TimeSlot } from '../types';

export function isTimeOverlap(a: TimeSlot, b: TimeSlot): boolean {
  const aStart = dayjs(a.start);
  const aEnd = dayjs(a.end);
  const bStart = dayjs(b.start);
  const bEnd = dayjs(b.end);

  return aStart.isBefore(bEnd) && bStart.isBefore(aEnd);
}

export function getDurationMinutes(slot: TimeSlot): number {
  return dayjs(slot.end).diff(dayjs(slot.start), 'minute');
}

export function isWithinAvailableHours(
  slot: TimeSlot,
  availableHours?: {
    weekdayStart: string;
    weekdayEnd: string;
    weekendStart?: string;
    weekendEnd?: string;
  }
): boolean {
  if (!availableHours) return true;

  const start = dayjs(slot.start);
  const end = dayjs(slot.end);
  const isWeekend = start.day() === 0 || start.day() === 6;

  const startTimeStr = isWeekend ? availableHours.weekendStart : availableHours.weekdayStart;
  const endTimeStr = isWeekend ? availableHours.weekendEnd : availableHours.weekdayEnd;

  if (!startTimeStr || !endTimeStr) return !isWeekend;

  const [sH, sM] = startTimeStr.split(':').map(Number);
  const [eH, eM] = endTimeStr.split(':').map(Number);

  const slotStartMinutes = start.hour() * 60 + start.minute();
  const slotEndMinutes = end.hour() * 60 + end.minute();
  const availStartMinutes = sH * 60 + sM;
  const availEndMinutes = eH * 60 + eM;

  return slotStartMinutes >= availStartMinutes && slotEndMinutes <= availEndMinutes;
}

export function parseTimeString(timeStr: string): { hour: number; minute: number } {
  const [h, m] = timeStr.split(':').map(Number);
  return { hour: h, minute: m };
}

export function getMinutesOfDay(date: Date): number {
  const d = dayjs(date);
  return d.hour() * 60 + d.minute();
}

export function roundToNearestMinutes(date: Date, minutes: number = 15): Date {
  const d = dayjs(date);
  const mins = d.minute();
  const remainder = mins % minutes;
  const rounded = remainder < minutes / 2 ? mins - remainder : mins + (minutes - remainder);
  return d.minute(rounded).second(0).millisecond(0).toDate();
}
