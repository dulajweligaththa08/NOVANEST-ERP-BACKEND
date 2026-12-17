import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'

import { env }          from './config/env'
import { logger }       from './config/logger'
import { errorHandler } from './shared/errors/errorHandler'

// ── BigInt JSON serialisation fix ─────────────────────────────────────────────
// BigInt fields (money cents) must be serialised as numbers.
// @ts-expect-error – BigInt.prototype.toJSON is not in the typedefs
BigInt.prototype.toJSON = function () { return this.toString() }

// ── Module routers ────────────────────────────────────────────────────────────
import customerFileRouter from './modules/customer-files/routes/customerFile.routes'
import authRouter         from './modules/auth/auth.routes'
import adminRouter        from './modules/admin/admin.routes'

const app = express()

// ── Security ──────────────────────────────────────────────────────────────────
app.use(helmet())
app.use(cors({
  origin:      env.FRONTEND_URL,
  credentials: true,
}))
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max:      100,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests.' } },
}))

// ── Parsing ───────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Logging ───────────────────────────────────────────────────────────────────
app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined'))

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', env: env.NODE_ENV, ts: new Date().toISOString() }),
)

// ── API v1 routes ─────────────────────────────────────────────────────────────
const v1 = express.Router()
v1.use('/auth',           authRouter)
v1.use('/customer-files', customerFileRouter)
v1.use('/admin',          adminRouter)
// Future modules added here: v1.use('/bookings', bookingRouter) etc.

app.use('/v1', v1)

// ── Error handler (must be last) ──────────────────────────────────────────────
app.use(errorHandler)

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(env.PORT, () => {
  logger.info(`🚀  NovaNest API running on http://localhost:${env.PORT}`)
  logger.info(`    Environment: ${env.NODE_ENV}`)
})

export default app
