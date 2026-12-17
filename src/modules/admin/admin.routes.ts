import { Router, Request, Response, NextFunction } from 'express'
import { z }                      from 'zod'
import { authenticate }           from '../../middleware/auth'
import { requirePermission }      from '../../middleware/rbac'
import { auditMiddleware }        from '../../middleware/audit'
import { sendOk, sendCreated, sendNoContent } from '../../shared/utils/response'
import { AppError }               from '../../shared/errors/AppError'
import {
  createUserSchema, updateUserSchema, updateUserStatusSchema,
  createRoleSchema, updateRoleSchema,
  updateVisibilitySchema, updateSettingsSchema,
} from './admin.validator'
import {
  adminUserService, adminRoleService,
  adminVisibilityService, adminAuditService, adminSettingsService,
} from './admin.service'

const router = Router()

// All admin routes require authentication + admin:access permission
router.use(authenticate)
router.use(requirePermission('admin:access'))

// ── Users ─────────────────────────────────────────────────────────────────────
router.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, pageSize, q, roleId } = req.query
    const result = await adminUserService.list({
      page:     page     ? Number(page)     : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      q:        q        ? String(q)        : undefined,
      roleId:   roleId   ? String(roleId)   : undefined,
    })
    return sendOk(res, result.users, { page: result.page, pageSize: result.pageSize, total: result.total })
  } catch (err) { next(err) }
})

router.get('/users/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    return sendOk(res, await adminUserService.getById(req.params.id))
  } catch (err) { next(err) }
})

router.post('/users', auditMiddleware('AdminUser'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = createUserSchema.parse(req.body)
    return sendCreated(res, await adminUserService.create(dto))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

router.patch('/users/:id', auditMiddleware('AdminUser'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = updateUserSchema.parse(req.body)
    return sendOk(res, await adminUserService.update(req.params.id, dto))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

router.patch('/users/:id/status', auditMiddleware('AdminUser'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = updateUserStatusSchema.parse(req.body)
    return sendOk(res, await adminUserService.updateStatus(req.params.id, dto))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

// ── Roles ─────────────────────────────────────────────────────────────────────
router.get('/roles', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    return sendOk(res, await adminRoleService.list())
  } catch (err) { next(err) }
})

router.get('/roles/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    return sendOk(res, await adminRoleService.getById(req.params.id))
  } catch (err) { next(err) }
})

router.post('/roles', auditMiddleware('AdminRole'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = createRoleSchema.parse(req.body)
    return sendCreated(res, await adminRoleService.create(dto))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

router.patch('/roles/:id', auditMiddleware('AdminRole'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = updateRoleSchema.parse(req.body)
    return sendOk(res, await adminRoleService.update(req.params.id, dto))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

router.delete('/roles/:id', auditMiddleware('AdminRole'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    await adminRoleService.delete(req.params.id)
    return sendNoContent(res)
  } catch (err) { next(err) }
})

// ── Role Visibility ───────────────────────────────────────────────────────────
router.get('/roles/:id/visibility', async (req: Request, res: Response, next: NextFunction) => {
  try {
    return sendOk(res, await adminVisibilityService.getForRole(req.params.id))
  } catch (err) { next(err) }
})

router.patch('/roles/:id/visibility', auditMiddleware('AdminRoleVisibility'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = updateVisibilitySchema.parse(req.body)
    return sendOk(res, await adminVisibilityService.update(req.params.id, dto))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

// ── Audit Log ─────────────────────────────────────────────────────────────────
router.get('/audit-log', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, pageSize, userId, entityType, from, to } = req.query
    const result = await adminAuditService.list({
      page:       page       ? Number(page)       : undefined,
      pageSize:   pageSize   ? Number(pageSize)   : undefined,
      userId:     userId     ? String(userId)     : undefined,
      entityType: entityType ? String(entityType) : undefined,
      from:       from       ? String(from)       : undefined,
      to:         to         ? String(to)         : undefined,
    })
    return sendOk(res, result.entries, { page: result.page, pageSize: result.pageSize, total: result.total })
  } catch (err) { next(err) }
})

// ── System Settings ───────────────────────────────────────────────────────────
router.get('/system-settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    return sendOk(res, await adminSettingsService.getAll())
  } catch (err) { next(err) }
})

router.patch('/system-settings', auditMiddleware('SystemSetting'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = updateSettingsSchema.parse(req.body)
    return sendOk(res, await adminSettingsService.update(dto, req.user!.sub))
  } catch (err) {
    if (err instanceof z.ZodError) return next(new AppError('VALIDATION_ERROR', 'Invalid input', err.errors))
    next(err)
  }
})

export default router
