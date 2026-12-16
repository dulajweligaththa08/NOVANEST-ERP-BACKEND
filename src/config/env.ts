import { z } from 'zod'
import dotenv from 'dotenv'
import path from 'path'

// Load from backend/.env (works in both dev and compiled dist/)
dotenv.config({ path: path.resolve(__dirname, '../../.env') })
// Fallback: also try root-level .env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const schema = z.object({
  NODE_ENV:            z.enum(['development', 'staging', 'production']).default('development'),
  PORT:                z.coerce.number().default(4000),
  DATABASE_URL:        z.string().min(1),
  JWT_ACCESS_SECRET:   z.string().min(16),
  JWT_REFRESH_SECRET:  z.string().min(16),
  JWT_ACCESS_TTL:      z.string().default('15m'),
  JWT_REFRESH_TTL_DAYS:z.coerce.number().default(7),
  FRONTEND_URL:        z.string().default('http://localhost:3000'),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  console.error('❌  Invalid environment variables:')
  console.error(parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const env = parsed.data
