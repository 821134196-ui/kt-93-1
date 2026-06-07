export interface AccessGrant {
  bookingId: string;
  userId: string;
  resourceIds: string[];
  validFrom: Date;
  validUntil: Date;
  granted: boolean;
}

export interface AccessLog {
  timestamp: Date;
  resourceId: string;
  userId: string;
  action: 'grant' | 'revoke' | 'entry' | 'deny';
  success: boolean;
}

export class AccessControlAdapter {
  private grants: Map<string, AccessGrant> = new Map();
  private logs: AccessLog[] = [];

  async grantAccess(params: {
    bookingId: string;
    userId: string;
    resourceIds: string[];
    validFrom: Date;
    validUntil: Date;
  }): Promise<AccessGrant> {
    const grant: AccessGrant = {
      ...params,
      granted: true,
    };
    this.grants.set(params.bookingId, grant);

    for (const resourceId of params.resourceIds) {
      this.logs.push({
        timestamp: new Date(),
        resourceId,
        userId: params.userId,
        action: 'grant',
        success: true,
      });
    }

    return grant;
  }

  async revokeAccess(bookingId: string): Promise<boolean> {
    const grant = this.grants.get(bookingId);
    if (!grant) return false;

    for (const resourceId of grant.resourceIds) {
      this.logs.push({
        timestamp: new Date(),
        resourceId,
        userId: grant.userId,
        action: 'revoke',
        success: true,
      });
    }

    return this.grants.delete(bookingId);
  }

  async verifyAccess(resourceId: string, userId: string): Promise<{ allowed: boolean; reason?: string }> {
    const now = new Date();
    for (const grant of this.grants.values()) {
      if (
        grant.userId === userId &&
        grant.resourceIds.includes(resourceId) &&
        now >= grant.validFrom &&
        now <= grant.validUntil &&
        grant.granted
      ) {
        this.logs.push({
          timestamp: now,
          resourceId,
          userId,
          action: 'entry',
          success: true,
        });
        return { allowed: true };
      }
    }

    this.logs.push({
      timestamp: now,
      resourceId,
      userId,
      action: 'deny',
      success: false,
    });
    return { allowed: false, reason: 'No valid access grant found' };
  }

  getGrants(): AccessGrant[] {
    return Array.from(this.grants.values());
  }

  getLogs(resourceId?: string): AccessLog[] {
    if (!resourceId) return [...this.logs];
    return this.logs.filter((l) => l.resourceId === resourceId);
  }
}

export const accessControlAdapter = new AccessControlAdapter();
