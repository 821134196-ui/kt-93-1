import { store } from '../../store/inMemoryStore';
import { Booking, ValidationResult, TimeSlot } from '../../types';
import { getDurationMinutes, isWithinAvailableHours } from '../../utils/timeUtils';
import { resourceService } from '../resourceCatalog';
import dayjs from 'dayjs';

export class RuleValidator {
  validateBooking(
    data: {
      resourceIds: string[];
      startTime: Date;
      endTime: Date;
      userDepartment: string;
      userId?: string;
      bookingId?: string;
    }
  ): ValidationResult {
    const errors: string[] = [];
    const rules = store.getBookingRules();
    const slot: TimeSlot = { start: data.startTime, end: data.endTime };
    const duration = getDurationMinutes(slot);

    if (duration < rules.minDurationMinutes) {
      errors.push(`预订时长不能少于 ${rules.minDurationMinutes} 分钟`);
    }
    if (duration > rules.maxDurationMinutes) {
      errors.push(`预订时长不能超过 ${rules.maxDurationMinutes} 分钟`);
    }

    const now = dayjs();
    const start = dayjs(data.startTime);
    const daysInAdvance = start.diff(now, 'day');
    if (daysInAdvance > rules.maxAdvanceBookingDays) {
      errors.push(`最多只能提前 ${rules.maxAdvanceBookingDays} 天预订`);
    }

    if (start.isBefore(now)) {
      errors.push('不能预订过去的时间');
    }

    for (const resourceId of data.resourceIds) {
      const resource = resourceService.getResource(resourceId);
      if (!resource) {
        errors.push(`资源不存在: ${resourceId}`);
        continue;
      }
      if (!resource.isActive) {
        errors.push(`资源不可用: ${resource.name}`);
        continue;
      }
      if (!isWithinAvailableHours(slot, resource.availableHours)) {
        errors.push(`资源 ${resource.name} 在该时段不可预订`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      conflicts: [],
    };
  }

  needsApproval(data: {
    startTime: Date;
    endTime: Date;
    userDepartment: string;
  }): boolean {
    const rules = store.getBookingRules();
    const durationHours = getDurationMinutes({ start: data.startTime, end: data.endTime }) / 60;

    if (durationHours > rules.requiresApprovalIfOverHours) {
      return true;
    }

    if (
      rules.departmentsRequiringApproval &&
      rules.departmentsRequiringApproval.includes(data.userDepartment)
    ) {
      return true;
    }

    return false;
  }

  getRules() {
    return store.getBookingRules();
  }

  updateRules(updates: Partial<ReturnType<typeof store.getBookingRules>>) {
    return store.updateBookingRules(updates);
  }
}

export const ruleValidator = new RuleValidator();
