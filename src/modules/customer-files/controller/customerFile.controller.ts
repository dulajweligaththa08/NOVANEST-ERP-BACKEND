import { Request, Response, NextFunction } from 'express'
import { customerFileService } from '../service/customerFile.service'
import {
  createCustomerFileSchema,
  updateChecklistSchema,
  updateStatusSchema,
} from '../validators/customerFile.validator'
import { sendOk, sendCreated } from '../../../shared/utils/response'

export const customerFileController = {

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const dto  = createCustomerFileSchema.parse(req.body)
      const file = await customerFileService.create(dto, req.user!.sub)
      return sendCreated(res, file)
    } catch (err) { next(err) }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, status, q } = req.query as Record<string, string>
      // scope: sales_executive only sees own files
      const ownOnly =
        req.user!.role === 'sales_executive'
          ? req.user!.sub
          : undefined

      const result = await customerFileService.list({
        page:        page     ? parseInt(page)     : 1,
        pageSize:    pageSize ? parseInt(pageSize) : 20,
        status,
        q,
        createdById: ownOnly,
      })
      return sendOk(res, result.files, {
        page: result.page, pageSize: result.pageSize, total: result.total,
      })
    } catch (err) { next(err) }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const file = await customerFileService.getById(req.params.id)
      return sendOk(res, file)
    } catch (err) { next(err) }
  },

  async updateChecklist(req: Request, res: Response, next: NextFunction) {
    try {
      const dto  = updateChecklistSchema.parse(req.body)
      const file = await customerFileService.updateChecklist(req.params.id, dto)
      return sendOk(res, file)
    } catch (err) { next(err) }
  },

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const dto  = updateStatusSchema.parse(req.body)
      const file = await customerFileService.updateStatus(req.params.id, dto)
      return sendOk(res, file)
    } catch (err) { next(err) }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await customerFileService.delete(req.params.id)
      return res.status(204).send()
    } catch (err) { next(err) }
  },

  async stats(req: Request, res: Response, next: NextFunction) {
    try {
      const ownOnly = req.user!.role === 'sales_executive' ? req.user!.sub : undefined
      const data = await customerFileService.stats(ownOnly)
      return sendOk(res, data)
    } catch (err) { next(err) }
  },

  async auditLog(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, q } = req.query as Record<string, string>
      const result = await customerFileService.auditLog({
        page:     page     ? parseInt(page)     : 1,
        pageSize: pageSize ? parseInt(pageSize) : 20,
        q,
      })
      return sendOk(res, result.entries, {
        page: result.page, pageSize: result.pageSize, total: result.total,
      })
    } catch (err) { next(err) }
  },
}
