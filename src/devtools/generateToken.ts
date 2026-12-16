/**
 * Dev utility — prints a valid JWT for the admin user.
 * Run: npx tsx src/devtools/generateToken.ts
 */
import jwt from 'jsonwebtoken'
import { prisma } from '../config/db'
import { env } from '../config/env'

async function main() {
  const user = await prisma.user.findUnique({
    where: { email: 'admin@novanest.lk' },
    include: { role: { include: { permissions: true } } },
  })
  if (!user) { console.error('Admin user not found — run seed first'); process.exit(1) }

  const token = jwt.sign(
    {
      sub:         user.id,
      role:        user.role.name,
      permissions: user.role.permissions.map(p => p.permission),
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '8h' },
  )
  console.log(token)
  await prisma.$disconnect()
}
main().catch(e => { console.error(e); process.exit(1) })
