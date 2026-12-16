import { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library'
import { ZodError } from 'zod'
import { AppError } from './AppError'
import { logger } from '../../config/logger'

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  // AppError — known, structured
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    })
  }

  // Zod validation error
  if (err instanceof ZodError) {
    return res.status(422).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.errors.map(e => ({ path: e.path.join('.'), message: e.message })),
      },
    })
  }

  // Prisma known errors
  if (err instanceof PrismaClientKnownRequestError) {
    if ((err as { code: string }).code === 'P2002') {
      return res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: 'A record with this value already exists.' },
      })
    }
    if ((err as { code: string }).code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Record not found.' },
      })
    }
  }

  // Unknown — 500
  logger.error(err, 'Unhandled error')
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL', message: 'An unexpected error occurred.' },
  })
}
