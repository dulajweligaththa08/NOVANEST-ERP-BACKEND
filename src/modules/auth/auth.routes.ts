import { Router, Request, Response, NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { prisma }   from '../../config/db'
import { env }      from '../../config/env'
import { AppError } from '../../shared/errors/AppError'
import { sendOk }   from '../../shared/utils/response'
import { authenticate } from '../../middleware/auth'

const router = Router()

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
})

// POST /v1/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body)

    const user = await prisma.user.findUnique({
      where:   { email },
      include: { role: { include: { permissions: true } } },
    })

    if (!user || user.status !== 'ACTIVE') {
      throw new AppError('UNAUTHENTICATED', 'Invalid email or password.')
    }

    // Check account lock
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AppError('UNAUTHENTICATED', 'Account temporarily locked. Try again later.')
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      // Increment failed count; lock after 5
      const failedLoginCount = user.failedLoginCount + 1
      const lockedUntil = failedLoginCount >= 5
        ? new Date(Date.now() + 15 * 60 * 1000)
        : null
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount, lockedUntil },
      })
      throw new AppError('UNAUTHENTICATED', 'Invalid email or password.')
    }

    // Reset failed count
    await prisma.user.update({
      where: { id: user.id },
      data:  { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    })

    const permissions = user.role.permissions.map(p => p.permission)

    // Load role visibility for UI access control
    const visibilityRows = await prisma.roleVisibility.findMany({
      where: { roleId: user.roleId },
    })
    // Build a flat map: `${scope}:${moduleKey}:${context ?? ''}` -> visible
    const visibility: Record<string, boolean> = {}
    for (const row of visibilityRows) {
      const key = `${row.scope}:${row.moduleKey}:${row.context ?? ''}`
      visibility[key] = row.visible
    }

    const accessToken = jwt.sign(
      { sub: user.id, role: user.role.name, permissions },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '8h' },
    )

    return sendOk(res, {
      accessToken,
      user: {
        id:         user.id,
        name:       user.name,
        email:      user.email,
        role:       user.role.name,
        permissions,
        visibility,
      },
    })
  } catch (err) { next(err) }
})

// GET /v1/auth/me
router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where:   { id: req.user!.sub },
      select:  { id: true, name: true, email: true, role: { select: { name: true } } },
    })
    if (!user) throw new AppError('NOT_FOUND', 'User not found.')
    return sendOk(res, user)
  } catch (err) { next(err) }
})

export default router
