import { prisma } from '../../config/db'

export interface AuditLogInput {
  action: string
  entity: string
  entityId?: string | number | null
  actorId: string
  actorEmail: string
  details?: Record<string, any> | null
  ipAddress?: string | null
}

export async function logAuditEvent(input: AuditLogInput) {
  try {
    await prisma.auditLog.create({
      data: {
        action: input.action,
        entity: input.entity,
        entityId: input.entityId !== undefined && input.entityId !== null ? String(input.entityId) : null,
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        details: input.details || undefined,
        ipAddress: input.ipAddress || null,
      },
    })
  } catch (err) {
    console.error('[AuditLog] Failed to record audit event:', err)
  }
}
