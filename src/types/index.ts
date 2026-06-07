export type ResourceType = 'meeting_room' | 'projector' | 'video_conference' | 'parking';

export type BookingStatus = 'pending_approval' | 'approved' | 'rejected' | 'checked_in' | 'completed' | 'cancelled' | 'auto_released';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface TimeSlot {
  start: Date;
  end: Date;
}

export interface MaintenanceWindow {
  id: string;
  resourceId: string;
  start: Date;
  end: Date;
  reason?: string;
}

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  location?: string;
  capacity?: number;
  description?: string;
  availableHours?: {
    weekdayStart: string;
    weekdayEnd: string;
    weekendStart?: string;
    weekendEnd?: string;
  };
  tags?: string[];
  features?: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RecurrenceRule {
  freq: 'daily' | 'weekly' | 'monthly';
  interval?: number;
  count?: number;
  until?: Date;
  byweekday?: number[];
  bymonthday?: number[];
}

export interface Booking {
  id: string;
  resourceIds: string[];
  title: string;
  description?: string;
  userId: string;
  userName: string;
  userDepartment: string;
  startTime: Date;
  endTime: Date;
  recurrence?: RecurrenceRule;
  recurrenceSeriesId?: string;
  status: BookingStatus;
  approvalStatus: ApprovalStatus;
  approverId?: string;
  requiresApproval: boolean;
  checkInTime?: Date;
  checkOutTime?: Date;
  qrCodeToken?: string;
  compensationApplied?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApprovalRecord {
  id: string;
  bookingId: string;
  approverId: string;
  approverName: string;
  decision: ApprovalStatus;
  comment?: string;
  decidedAt: Date;
}

export interface BookingRules {
  minDurationMinutes: number;
  maxDurationMinutes: number;
  maxAdvanceBookingDays: number;
  requiresApprovalIfOverHours: number;
  departmentsRequiringApproval?: string[];
  autoReleaseAfterMinutes: number;
}

export interface ConflictDetail {
  bookingId: string;
  resourceId: string;
  conflictingStart: Date;
  conflictingEnd: Date;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  conflicts: ConflictDetail[];
}

export interface StatisticsFilter {
  startDate: Date;
  endDate: Date;
  resourceType?: ResourceType;
  department?: string;
}

export interface UtilizationStat {
  resourceId: string;
  resourceName: string;
  totalBookedMinutes: number;
  totalAvailableMinutes: number;
  utilizationRate: number;
}

export interface PeakHourStat {
  hour: number;
  bookingCount: number;
}

export interface DepartmentStat {
  department: string;
  bookingCount: number;
  totalMinutes: number;
}
