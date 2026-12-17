import bcrypt from 'bcryptjs'
import { prisma }    from '../../config/db'
import { AppError }  from '../../shared/errors/AppError'
import {
  CreateUserDto, UpdateUserDto, UpdateUserStatusDto,
  CreateRoleDto, UpdateRoleDto,
  UpdateVisibilityDto, UpdateSettingsDto,
} from './admin.validator'

// ── Helpers ───────────────────────────────────────────────────────────────────
const USER_SELECT = {
  id: true, name: true, email: true, phone: true, employeeId: true,
  status: true, lastLoginAt: true, createdAt: true,
  role: { select: { id: true, name: true } },
} as const

// ── Users ─────────────────────────────────────────────────────────────────────
export const adminUserService = {
  async list(params: { page?: number; pageSize?: number; q?: string; roleId?: string }) {
    const page     = params.page     ?? 1
    const pageSize = Math.min(params.pageSize ?? 20, 100)
    const skip     = (page - 1) * pageSize

    const where: Record<string, unknown> = {}
    if (params.roleId) where.roleId = params.roleId
    if (params.q) {
      where.OR = [
        { name:  { contains: params.q, mode: 'insensitive' } },
        { email: { contains: params.q, mode: 'insensitive' } },
      ]
    }

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({ where, skip, take: pageSize, orderBy: { createdAt: 'desc' }, select: USER_SELECT }),
      prisma.user.count({ where }),
    ])

    return { users, total, page, pageSize }
  },

  async getById(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: USER_SELECT })
    if (!user) throw new AppError('NOT_FOUND', `User ${id} not found.`)
    return user
  },

  async create(dto: CreateUserDto) {
    const existing = await prisma.user.findUnique({ where: { email: dto.email } })
    if (existing) throw new AppError('CONFLICT', `Email ${dto.email} is already in use.`)

    const role = await prisma.role.findUnique({ where: { id: dto.roleId } })
    if (!role) throw new AppError('NOT_FOUND', `Role ${dto.roleId} not found.`)

    const passwordHash = await bcrypt.hash(dto.password, 12)
    return prisma.user.create({
      data: {
        name: dto.name, email: dto.email, passwordHash,
        roleId: dto.roleId,
        employeeId: dto.employeeId,
        phone: dto.phone,
      },
      select: USER_SELECT,
    })
  },

  async update(id: string, dto: UpdateUserDto) {
    await this.getById(id)
    if (dto.email) {
      const conflict = await prisma.user.findFirst({ where: { email: dto.email, NOT: { id } } })
      if (conflict) throw new AppError('CONFLICT', `Email ${dto.email} is already in use.`)
    }
    if (dto.roleId) {
      const role = await prisma.role.findUnique({ where: { id: dto.roleId } })
      if (!role) throw new AppError('NOT_FOUND', `Role ${dto.roleId} not found.`)
    }
    return prisma.user.update({ where: { id }, data: dto, select: USER_SELECT })
  },

  async updateStatus(id: string, dto: UpdateUserStatusDto) {
    await this.getById(id)
    return prisma.user.update({ where: { id }, data: { status: dto.status }, select: USER_SELECT })
  },
}

// ── Roles ─────────────────────────────────────────────────────────────────────
const ROLE_INCLUDE = {
  permissions: { select: { permission: true } },
  _count: { select: { users: true } },
} as const

export const adminRoleService = {
  async list() {
    const roles = await prisma.role.findMany({
      orderBy:  { name: 'asc' },
      include:  ROLE_INCLUDE,
    })
    return roles.map(r => ({
      ...r,
      permissions: r.permissions.map(p => p.permission),
      userCount:   r._count.users,
    }))
  },

  async getById(id: string) {
    const role = await prisma.role.findUnique({ where: { id }, include: ROLE_INCLUDE })
    if (!role) throw new AppError('NOT_FOUND', `Role ${id} not found.`)
    return { ...role, permissions: role.permissions.map(p => p.permission), userCount: role._count.users }
  },

  async create(dto: CreateRoleDto) {
    const existing = await prisma.role.findUnique({ where: { name: dto.name } })
    if (existing) throw new AppError('CONFLICT', `Role "${dto.name}" already exists.`)

    const role = await prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
        permissions: { create: dto.permissions.map(p => ({ permission: p })) },
      },
      include: ROLE_INCLUDE,
    })
    return { ...role, permissions: role.permissions.map(p => p.permission), userCount: 0 }
  },

  async update(id: string, dto: UpdateRoleDto) {
    await this.getById(id)
    if (dto.name) {
      const conflict = await prisma.role.findFirst({ where: { name: dto.name, NOT: { id } } })
      if (conflict) throw new AppError('CONFLICT', `Role "${dto.name}" already exists.`)
    }

    if (dto.permissions !== undefined) {
      // Replace all permissions atomically
      await prisma.$transaction([
        prisma.rolePermission.deleteMany({ where: { roleId: id } }),
        prisma.rolePermission.createMany({
          data: dto.permissions.map(p => ({ roleId: id, permission: p })),
        }),
      ])
    }

    const { permissions: _p, ...rest } = dto  // eslint-disable-line @typescript-eslint/no-unused-vars
    const role = await prisma.role.update({
      where: { id },
      data: rest,
      include: ROLE_INCLUDE,
    })
    return { ...role, permissions: role.permissions.map(p => p.permission), userCount: role._count.users }
  },

  async delete(id: string) {
    const role = await this.getById(id)
    if (role.userCount > 0) {
      throw new AppError('BUSINESS_RULE', `Cannot delete role "${role.name}" — ${role.userCount} user(s) are assigned to it.`)
    }
    await prisma.role.delete({ where: { id } })
  },
}

// ── Role Visibility ───────────────────────────────────────────────────────────
export const adminVisibilityService = {
  async getForRole(roleId: string) {
    const rows = await prisma.roleVisibility.findMany({ where: { roleId } })
    return rows
  },

  async update(roleId: string, dto: UpdateVisibilityDto) {
    // Upsert each item
    await prisma.$transaction(
      dto.items.map(item =>
        prisma.roleVisibility.upsert({
          where: {
            roleId_scope_moduleKey_context: {
              roleId,
              scope:     item.scope,
              moduleKey: item.moduleKey,
              context:   item.context ?? '',
            },
          },
          update: { visible: item.visible },
          create: {
            roleId,
            scope:     item.scope,
            moduleKey: item.moduleKey,
            context:   item.context ?? '',
            visible:   item.visible,
          },
        }),
      ),
    )
    return this.getForRole(roleId)
  },
}

// ── Audit Log ─────────────────────────────────────────────────────────────────
export const adminAuditService = {
  async list(params: {
    page?: number; pageSize?: number
    userId?: string; entityType?: string
    from?: string; to?: string
  }) {
    const page     = params.page     ?? 1
    const pageSize = Math.min(params.pageSize ?? 25, 100)
    const skip     = (page - 1) * pageSize

    const where: Record<string, unknown> = {}
    if (params.userId)     where.userId     = params.userId
    if (params.entityType) where.entityType = params.entityType
    if (params.from || params.to) {
      where.createdAt = {
        ...(params.from ? { gte: new Date(params.from) } : {}),
        ...(params.to   ? { lte: new Date(params.to)   } : {}),
      }
    }

    const [entries, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.auditLog.count({ where }),
    ])

    return { entries, total, page, pageSize }
  },
}

// ── System Settings ───────────────────────────────────────────────────────────
export const adminSettingsService = {
  async getAll() {
    const rows = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } })
    // Return as a flat key→value map
    return Object.fromEntries(rows.map(r => [r.key, r.value]))
  },

  async update(dto: UpdateSettingsDto, updatedById: string) {
    await prisma.$transaction(
      Object.entries(dto).map(([key, value]) =>
        prisma.systemSetting.upsert({
          where:  { key },
          update: { value: value as never, updatedById, updatedAt: new Date() },
          create: { key, value: value as never, updatedById },
        }),
      ),
    )
    return this.getAll()
  },
}
