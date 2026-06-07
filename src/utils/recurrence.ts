import { RecurrenceRule, TimeSlot } from '../types';
import dayjs from 'dayjs';

const MAX_INSTANCES = 365;

export function expandRecurrence(
  baseSlot: TimeSlot,
  rule: RecurrenceRule
): TimeSlot[] {
  const instances: TimeSlot[] = [];
  const duration = dayjs(baseSlot.end).diff(dayjs(baseSlot.start), 'minute');
  const interval = rule.interval ?? 1;
  const count = rule.count ?? MAX_INSTANCES;
  const until = rule.until ? dayjs(rule.until) : null;

  let current = dayjs(baseSlot.start);

  for (let i = 0; i < count && instances.length < MAX_INSTANCES; i++) {
    if (until && current.isAfter(until)) break;

    const instanceStart = current.toDate();
    const instanceEnd = current.add(duration, 'minute').toDate();

    let matches = true;
    if (rule.byweekday && rule.byweekday.length > 0) {
      matches = rule.byweekday.includes(current.day());
    }
    if (rule.bymonthday && rule.bymonthday.length > 0) {
      matches = matches && rule.bymonthday.includes(current.date());
    }

    if (matches) {
      instances.push({ start: instanceStart, end: instanceEnd });
    }

    switch (rule.freq) {
      case 'daily':
        current = current.add(interval, 'day');
        break;
      case 'weekly':
        if (rule.byweekday && rule.byweekday.length > 0 && i < count - 1) {
          current = current.add(1, 'day');
          const nextWeekday = findNextWeekday(current, rule.byweekday, interval);
          if (nextWeekday) current = nextWeekday;
          else current = current.add(interval, 'week');
        } else {
          current = current.add(interval, 'week');
        }
        break;
      case 'monthly':
        current = current.add(interval, 'month');
        break;
    }
  }

  return instances;
}

function findNextWeekday(
  from: dayjs.Dayjs,
  weekdays: number[],
  interval: number
): dayjs.Dayjs | null {
  const sorted = [...weekdays].sort((a, b) => a - b);
  let cursor = from;
  for (let i = 0; i < 14; i++) {
    if (sorted.includes(cursor.day())) {
      if (i > 0 || cursor.isAfter(from)) return cursor;
    }
    cursor = cursor.add(1, 'day');
  }
  return from.add(interval, 'week');
}

export function rruleToText(rule: RecurrenceRule): string {
  const freqMap: Record<RecurrenceRule['freq'], string> = {
    daily: '每天',
    weekly: '每周',
    monthly: '每月',
  };
  let text = freqMap[rule.freq];
  if (rule.interval && rule.interval > 1) {
    text = `每${rule.interval}${rule.freq === 'daily' ? '天' : rule.freq === 'weekly' ? '周' : '月'}`;
  }
  if (rule.byweekday && rule.byweekday.length > 0) {
    const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    text += ` ${rule.byweekday.map((d) => dayNames[d]).join('、')}`;
  }
  if (rule.count) {
    text += ` 共${rule.count}次`;
  }
  if (rule.until) {
    text += ` 至${dayjs(rule.until).format('YYYY-MM-DD')}`;
  }
  return text;
}
