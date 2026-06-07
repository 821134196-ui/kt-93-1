import { v4 as uuidv4 } from 'uuid';
import {
  Resource,
  Booking,
  MaintenanceWindow,
  ApprovalRecord,
  BookingRules,
} from '../types';

class InMemoryStore {
  private resources: Map<string, Resource> = new Map();
  private bookings: Map<string, Booking> = new Map();
  private maintenanceWindows: Map<string, MaintenanceWindow> = new Map();
  private approvals: Map<string, ApprovalRecord> = new Map();
  private bookingRules: BookingRules;

  constructor() {
    this.bookingRules = {
      minDurationMinutes: 15,
      maxDurationMinutes: 480,
      maxAdvanceBookingDays: 30,
      requiresApprovalIfOverHours: 4,
      autoReleaseAfterMinutes: 15,
    };
  }

  generateId(): string {
    return uuidv4();
  }

  getResources(): Resource[] {
    return Array.from(this.resources.values());
  }

  getResourceById(id: string): Resource | undefined {
    return this.resources.get(id);
  }

  addResource(resource: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>): Resource {
    const now = new Date();
    const newResource: Resource = {
      ...resource,
      id: this.generateId(),
      createdAt: now,
      updatedAt: now,
    };
    this.resources.set(newResource.id, newResource);
    return newResource;
  }

  updateResource(id: string, updates: Partial<Resource>): Resource | undefined {
    const existing = this.resources.get(id);
    if (!existing) return undefined;
    const updated: Resource = { ...existing, ...updates, updatedAt: new Date() };
    this.resources.set(id, updated);
    return updated;
  }

  deleteResource(id: string): boolean {
    return this.resources.delete(id);
  }

  getBookings(): Booking[] {
    return Array.from(this.bookings.values());
  }

  getBookingById(id: string): Booking | undefined {
    return this.bookings.get(id);
  }

  getBookingsByResource(resourceId: string): Booking[] {
    return this.getBookings().filter((b) => b.resourceIds.includes(resourceId));
  }

  getBookingsBySeriesId(seriesId: string): Booking[] {
    return this.getBookings().filter((b) => b.recurrenceSeriesId === seriesId);
  }

  addBooking(booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Booking {
    const now = new Date();
    const newBooking: Booking = {
      ...booking,
      id: this.generateId(),
      createdAt: now,
      updatedAt: now,
    };
    this.bookings.set(newBooking.id, newBooking);
    return newBooking;
  }

  updateBooking(id: string, updates: Partial<Booking>): Booking | undefined {
    const existing = this.bookings.get(id);
    if (!existing) return undefined;
    const updated: Booking = { ...existing, ...updates, updatedAt: new Date() };
    this.bookings.set(id, updated);
    return updated;
  }

  deleteBooking(id: string): boolean {
    return this.bookings.delete(id);
  }

  getMaintenanceWindows(): MaintenanceWindow[] {
    return Array.from(this.maintenanceWindows.values());
  }

  getMaintenanceWindowsByResource(resourceId: string): MaintenanceWindow[] {
    return this.getMaintenanceWindows().filter((m) => m.resourceId === resourceId);
  }

  addMaintenanceWindow(
    window: Omit<MaintenanceWindow, 'id'>
  ): MaintenanceWindow {
    const newWindow: MaintenanceWindow = {
      ...window,
      id: this.generateId(),
    };
    this.maintenanceWindows.set(newWindow.id, newWindow);
    return newWindow;
  }

  deleteMaintenanceWindow(id: string): boolean {
    return this.maintenanceWindows.delete(id);
  }

  getApprovals(): ApprovalRecord[] {
    return Array.from(this.approvals.values());
  }

  getApprovalsByBooking(bookingId: string): ApprovalRecord[] {
    return this.getApprovals().filter((a) => a.bookingId === bookingId);
  }

  addApproval(approval: Omit<ApprovalRecord, 'id'>): ApprovalRecord {
    const newApproval: ApprovalRecord = {
      ...approval,
      id: this.generateId(),
    };
    this.approvals.set(newApproval.id, newApproval);
    return newApproval;
  }

  getBookingRules(): BookingRules {
    return { ...this.bookingRules };
  }

  updateBookingRules(rules: Partial<BookingRules>): BookingRules {
    this.bookingRules = { ...this.bookingRules, ...rules };
    return { ...this.bookingRules };
  }
}

export const store = new InMemoryStore();
