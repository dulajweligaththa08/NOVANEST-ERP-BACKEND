/**
 * Development seed — creates:
 *   1. super_admin Role with key permissions
 *   2. One admin User  (admin@novanest.lk / Admin@1234)
 *
 * Run from backend/: npx tsx src/seed.ts
 */
import { prisma } from './config/db'
import bcrypt from 'bcryptjs'

async function main() {
  // ── Role ────────────────────────────────────────────────────────────────
  const role = await prisma.role.upsert({
    where:  { name: 'super_admin' },
    update: {},
    create: { name: 'super_admin', description: 'Full system access' },
  })
  console.log('✔ Role:', role.name)

  // ── Permissions ─────────────────────────────────────────────────────────
  const permissions = [
    'customer-files:manage',
    'bookings:create',
    'bookings:confirm',
    'customers:read',
    'customers:write',
    'documents:manage',
    'reports:view-all',
    'reports:export',
  ]
  for (const perm of permissions) {
    await prisma.rolePermission.upsert({
      where:  { roleId_permission: { roleId: role.id, permission: perm } },
      update: {},
      create: { roleId: role.id, permission: perm },
    })
  }
  console.log('✔ Permissions seeded:', permissions.length)

  // ── Admin user ───────────────────────────────────────────────────────────
  const hash = await bcrypt.hash('Admin@1234', 12)
  const user = await prisma.user.upsert({
    where:  { email: 'admin@novanest.lk' },
    update: {},
    create: {
      name:         'System Administrator',
      email:        'admin@novanest.lk',
      passwordHash: hash,
      roleId:       role.id,
      status:       'ACTIVE',
    },
  })
  console.log('✔ Admin user:', user.email)
  console.log('\n  Login credentials:')
  console.log('  Email:    admin@novanest.lk')
  console.log('  Password: Admin@1234')
  console.log('\nSeed complete ✓')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
