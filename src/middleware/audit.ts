import { Request, Response, NextFunction } from 'express'
import { prisma } from '../config/db'
import { logger } from '../config/logger'

/** Wraps res.json to capture the outgoing body for before/after snapshots. */
export function auditMiddleware(entityType: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next()

    const originalJson = res.json.bind(res)
    res.json = function (body: unknown) {
      if (res.statusCode < 400 && req.user) {
        const entityId =
          (body as Record<string, Record<string, string>>)?.data?.id ?? (req.params.id ?? undefined)

        prisma.auditLog
          .create({
            data: {
              userId:     req.user.sub,
              action:     req.method,
              entityType,
              entityId:   entityId as string | undefined,
              after:      body as object,
              ip:         req.ip,
            },
          })
          .catch((e: unknown) => logger.error(e, 'AuditLog write failed'))
      }
      return originalJson(body)
    }
    next()
  }
}
