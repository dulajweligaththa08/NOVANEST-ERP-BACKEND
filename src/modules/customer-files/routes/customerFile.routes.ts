import { Router } from 'express'
import { customerFileController } from '../controller/customerFile.controller'
import { authenticate }           from '../../../middleware/auth'
import { requirePermission }      from '../../../middleware/rbac'
import { auditMiddleware }        from '../../../middleware/audit'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Audit all mutations on this entity
router.use(auditMiddleware('CustomerFile'))

/**
 * GET  /v1/customer-files/stats     — KPI counts for dashboard
 */
router.get('/stats', requirePermission('customer-files:manage'), customerFileController.stats)

/**
 * GET  /v1/customer-files/audit-log — audit entries for CustomerFile entity
 */
router.get('/audit-log', requirePermission('customer-files:manage'), customerFileController.auditLog)

/**
 * GET  /v1/customer-files        — list (paginated, filterable)
 * POST /v1/customer-files        — create new file
 */
router
  .route('/')
  .get(requirePermission('customer-files:manage'), customerFileController.list)
  .post(requirePermission('customer-files:manage'), customerFileController.create)

/**
 * GET    /v1/customer-files/:id              — get full file with checklist
 * DELETE /v1/customer-files/:id              — delete (super_admin only via RBAC)
 */
router
  .route('/:id')
  .get(requirePermission('customer-files:manage'), customerFileController.getById)
  .delete(requirePermission('customer-files:manage'), customerFileController.delete)

/**
 * PATCH /v1/customer-files/:id/checklist  — update received/date on checklist items
 */
router.patch(
  '/:id/checklist',
  requirePermission('customer-files:manage'),
  customerFileController.updateChecklist,
)

/**
 * PATCH /v1/customer-files/:id/status  — transition OPEN→IN_REVIEW→COMPLETE→ARCHIVED
 */
router.patch(
  '/:id/status',
  requirePermission('customer-files:manage'),
  customerFileController.updateStatus,
)

export default router
