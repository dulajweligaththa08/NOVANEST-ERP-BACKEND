import { z } from 'zod'

// ── Users ─────────────────────────────────────────────────────────────────────
export const createUserSchema = z.object({
  name:       z.string().min(1).max(120),
  email:      z.string().email(),
  password:   z.string().min(8),
  roleId:     z.string().uuid(),
  employeeId: z.string().optional(),
  phone:      z.string().optional(),
})

export const updateUserSchema = z.object({
  name:       z.string().min(1).max(120).optional(),
  email:      z.string().email().optional(),
  roleId:     z.string().uuid().optional(),
  employeeId: z.string().optional(),
  phone:      z.string().optional(),
})

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
})

export type CreateUserDto        = z.infer<typeof createUserSchema>
export type UpdateUserDto        = z.infer<typeof updateUserSchema>
export type UpdateUserStatusDto  = z.infer<typeof updateUserStatusSchema>

// ── Roles ─────────────────────────────────────────────────────────────────────
export const createRoleSchema = z.object({
  name:        z.string().min(1).max(60),
  description: z.string().optional(),
  permissions: z.array(z.string()).default([]),
})

export const updateRoleSchema = z.object({
  name:        z.string().min(1).max(60).optional(),
  description: z.string().optional(),
  permissions: z.array(z.string()).optional(),
})

export type CreateRoleDto = z.infer<typeof createRoleSchema>
export type UpdateRoleDto = z.infer<typeof updateRoleSchema>

// ── Role Visibility ───────────────────────────────────────────────────────────
export const visibilityItemSchema = z.object({
  scope:     z.enum(['dashboard', 'module_landing', 'section_nav']),
  moduleKey: z.string().min(1),
  context:   z.string().optional(),
  visible:   z.boolean(),
})

export const updateVisibilitySchema = z.object({
  items: z.array(visibilityItemSchema),
})

export type VisibilityItem      = z.infer<typeof visibilityItemSchema>
export type UpdateVisibilityDto = z.infer<typeof updateVisibilitySchema>

// ── System Settings ───────────────────────────────────────────────────────────
export const updateSettingsSchema = z.record(z.string(), z.unknown())
export type UpdateSettingsDto = z.infer<typeof updateSettingsSchema>
