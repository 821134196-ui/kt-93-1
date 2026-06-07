import { store } from '../../store/inMemoryStore';
import { Resource, ResourceType, MaintenanceWindow, TimeSlot } from '../../types';
import { isTimeOverlap, isWithinAvailableHours } from '../../utils/timeUtils';

export class ResourceService {
  listResources(filters?: { type?: ResourceType; isActive?: boolean }): Resource[] {
    let resources = store.getResources();
    if (filters?.type) {
      resources = resources.filter((r) => r.type === filters.type);
    }
    if (filters?.isActive !== undefined) {
      resources = resources.filter((r) => r.isActive === filters.isActive);
    }
    return resources;
  }

  getResource(id: string): Resource | undefined {
    return store.getResourceById(id);
  }

  createResource(data: {
    name: string;
    type: ResourceType;
    location?: string;
    capacity?: number;
    description?: string;
    availableHours?: Resource['availableHours'];
    tags?: string[];
    features?: string[];
  }): Resource {
    return store.addResource({
      ...data,
      isActive: true,
    });
  }

  updateResource(id: string, updates: Partial<Resource>): Resource | undefined {
    return store.updateResource(id, updates);
  }

  deactivateResource(id: string): Resource | undefined {
    return store.updateResource(id, { isActive: false });
  }

  activateResource(id: string): Resource | undefined {
    return store.updateResource(id, { isActive: true });
  }

  deleteResource(id: string): boolean {
    return store.deleteResource(id);
  }

  getAvailableResources(slot: TimeSlot, type?: ResourceType): Resource[] {
    const resources = this.listResources({ type, isActive: true });
    return resources.filter((r) => this.isResourceAvailable(r.id, slot));
  }

  isResourceAvailable(resourceId: string, slot: TimeSlot, excludeBookingId?: string): boolean {
    const resource = store.getResourceById(resourceId);
    if (!resource || !resource.isActive) return false;

    if (!isWithinAvailableHours(slot, resource.availableHours)) {
      return false;
    }

    const maintenance = store.getMaintenanceWindowsByResource(resourceId);
    for (const m of maintenance) {
      if (isTimeOverlap(slot, { start: m.start, end: m.end })) {
        return false;
      }
    }

    const bookings = store.getBookingsByResource(resourceId).filter((b) => {
      if (excludeBookingId && b.id === excludeBookingId) return false;
      return ['approved', 'pending_approval', 'checked_in'].includes(b.status);
    });

    for (const b of bookings) {
      if (isTimeOverlap(slot, { start: b.startTime, end: b.endTime })) {
        return false;
      }
    }

    return true;
  }

  listMaintenanceWindows(resourceId?: string): MaintenanceWindow[] {
    if (resourceId) {
      return store.getMaintenanceWindowsByResource(resourceId);
    }
    return store.getMaintenanceWindows();
  }

  addMaintenanceWindow(data: {
    resourceId: string;
    start: Date;
    end: Date;
    reason?: string;
  }): MaintenanceWindow {
    return store.addMaintenanceWindow(data);
  }

  removeMaintenanceWindow(id: string): boolean {
    return store.deleteMaintenanceWindow(id);
  }
}

export const resourceService = new ResourceService();
