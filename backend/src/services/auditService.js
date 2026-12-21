import { AuditLog } from '../models/AuditLog.js';

export const logAuditEvent = async ({
  actorId,
  action,
  resourceType,
  resourceId = null,
  metadata = undefined,
}) => {
  try {
    await AuditLog.create({
      actorId,
      action,
      resourceType,
      resourceId,
      metadata,
      timestamp: new Date(),
    });
  } catch {
    // Non-blocking audit trail
  }
};
