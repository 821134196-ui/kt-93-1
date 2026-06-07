import { bookingService } from '../bookingEngine';
import { resourceService } from '../resourceCatalog';
import { store } from '../../store/inMemoryStore';
import {
  StatisticsFilter,
  UtilizationStat,
  PeakHourStat,
  DepartmentStat,
  Booking,
} from '../../types';
import { getDurationMinutes } from '../../utils/timeUtils';
import dayjs from 'dayjs';

export class StatisticsService {
  getUtilization(filter: StatisticsFilter): UtilizationStat[] {
    const resources = resourceService.listResources({
      type: filter.resourceType,
      isActive: true,
    });

    const totalDays = dayjs(filter.endDate).diff(dayjs(filter.startDate), 'day') + 1;
    const minutesPerDay = 12 * 60;
    const totalAvailableMinutes = totalDays * minutesPerDay;

    return resources.map((resource) => {
      const bookings = bookingService
        .listBookings()
        .filter((b) => {
          if (!b.resourceIds.includes(resource.id)) return false;
          if (!['approved', 'checked_in', 'completed'].includes(b.status)) return false;
          if (dayjs(b.endTime).isBefore(filter.startDate)) return false;
          if (dayjs(b.startTime).isAfter(filter.endDate)) return false;
          return true;
        });

      const totalBookedMinutes = bookings.reduce((sum, b) => {
        const bStart = dayjs(b.startTime);
        const bEnd = dayjs(b.endTime);
        const fStart = dayjs(filter.startDate);
        const fEnd = dayjs(filter.endDate);
        const overlapStart = bStart.isAfter(fStart) ? bStart : fStart;
        const overlapEnd = bEnd.isBefore(fEnd) ? bEnd : fEnd;
        const overlapMinutes = overlapEnd.diff(overlapStart, 'minute');
        return sum + Math.max(0, overlapMinutes);
      }, 0);

      return {
        resourceId: resource.id,
        resourceName: resource.name,
        totalBookedMinutes,
        totalAvailableMinutes,
        utilizationRate: totalAvailableMinutes > 0
          ? Math.round((totalBookedMinutes / totalAvailableMinutes) * 10000) / 100
          : 0,
      };
    });
  }

  getPeakHours(filter: StatisticsFilter): PeakHourStat[] {
    const hourCounts = new Map<number, number>();
    for (let h = 8; h <= 20; h++) {
      hourCounts.set(h, 0);
    }

    const bookings = this.getFilteredBookings(filter);
    for (const booking of bookings) {
      const startHour = dayjs(booking.startTime).hour();
      const endHour = dayjs(booking.endTime).hour();
      for (let h = startHour; h <= endHour; h++) {
        if (hourCounts.has(h)) {
          hourCounts.set(h, (hourCounts.get(h) ?? 0) + 1);
        }
      }
    }

    return Array.from(hourCounts.entries())
      .map(([hour, bookingCount]) => ({ hour, bookingCount }))
      .sort((a, b) => b.bookingCount - a.bookingCount);
  }

  getDepartmentStats(filter: StatisticsFilter): DepartmentStat[] {
    const deptMap = new Map<string, { bookingCount: number; totalMinutes: number }>();
    const bookings = this.getFilteredBookings(filter);

    for (const booking of bookings) {
      const dept = booking.userDepartment || '未分配';
      const current = deptMap.get(dept) ?? { bookingCount: 0, totalMinutes: 0 };
      current.bookingCount += 1;
      current.totalMinutes += getDurationMinutes({
        start: booking.startTime,
        end: booking.endTime,
      });
      deptMap.set(dept, current);
    }

    return Array.from(deptMap.entries())
      .map(([department, stats]) => ({
        department,
        bookingCount: stats.bookingCount,
        totalMinutes: stats.totalMinutes,
      }))
      .sort((a, b) => b.bookingCount - a.bookingCount);
  }

  getOverview(filter: StatisticsFilter) {
    const bookings = this.getFilteredBookings(filter);
    const totalMinutes = bookings.reduce(
      (sum, b) =>
        sum +
        getDurationMinutes({ start: b.startTime, end: b.endTime }),
      0
    );
    const checkedInCount = bookings.filter((b) => b.status === 'checked_in' || b.status === 'completed').length;
    const autoReleasedCount = bookings.filter((b) => b.status === 'auto_released').length;
    const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;

    return {
      totalBookings: bookings.length,
      totalMinutes,
      checkedInCount,
      autoReleasedCount,
      cancelledCount,
      checkInRate: bookings.length > 0
        ? Math.round((checkedInCount / bookings.length) * 10000) / 100
        : 0,
    };
  }

  private getFilteredBookings(filter: StatisticsFilter): Booking[] {
    return bookingService.listBookings().filter((b) => {
      if (filter.department && b.userDepartment !== filter.department) return false;
      if (filter.resourceType) {
        const hasResourceType = b.resourceIds.some((id) => {
          const r = resourceService.getResource(id);
          return r?.type === filter.resourceType;
        });
        if (!hasResourceType) return false;
      }
      if (dayjs(b.endTime).isBefore(filter.startDate)) return false;
      if (dayjs(b.startTime).isAfter(filter.endDate)) return false;
      return true;
    });
  }
}

export const statisticsService = new StatisticsService();
