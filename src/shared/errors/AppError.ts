export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BUSINESS_RULE'
  | 'RATE_LIMITED'
  | 'INTERNAL'

const STATUS_MAP: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 422,
  UNAUTHENTICATED:  401,
  FORBIDDEN:        403,
  NOT_FOUND:        404,
  CONFLICT:         409,
  BUSINESS_RULE:    422,
  RATE_LIMITED:     429,
  INTERNAL:         500,
}

export class AppError extends Error {
  public readonly code:       ErrorCode
  public readonly statusCode: number
  public readonly details?:   unknown[]

  constructor(code: ErrorCode, message: string, details?: unknown[]) {
    super(message)
    this.name       = 'AppError'
    this.code       = code
    this.statusCode = STATUS_MAP[code]
    this.details    = details
    Error.captureStackTrace(this, this.constructor)
  }
}
