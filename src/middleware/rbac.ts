import { Request, Response, NextFunction } from 'express'
import { AppError } from '../shared/errors/AppError'

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('UNAUTHENTICATED', 'Not authenticated')
    }
    // super_admin bypasses all permission checks (but is still audited)
    if (req.user.role === 'super_admin') return next()

    if (!req.user.permissions.includes(permission)) {
      throw new AppError('FORBIDDEN', `Missing permission: ${permission}`)
    }
    next()
  }
}
