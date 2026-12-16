import { prisma } from '../../../config/db'
import { AppError } from '../../../shared/errors/AppError'
import { CHECKLIST_ITEMS } from '../constants/checklistItems'
import {
  CreateCustomerFileDto,
  UpdateChecklistDto,
  UpdateStatusDto,
} from '../validators/customerFile.validator'

// ── Money helpers ─────────────────────────────────────────────────────────────
function parseCents(display: string | undefined): bigint {
  if (!display) return 0n
  const num = parseFloat(display.replace(/,/g, ''))
  if (isNaN(num)) return 0n
  return BigInt(Math.round(num * 100))
}

// ── Auto-generate file reference number ──────────────────────────────────────
async function generateFileRef(): Promise<string> {
  const year = new Date().getFullYear()
  const count = await prisma.customerFile.count({
    where: { fileReferenceNo: { startsWith: `FILE-${year}-` } },
  })
  return `FILE-${year}-${String(count + 1).padStart(4, '0')}`
}

// ─────────────────────────────────────────────────────────────────────────────
export const customerFileService = {

  // ── CREATE ────────────────────────────────────────────────────────────────
  async create(dto: CreateCustomerFileDto, createdById: string) {
    const fileReferenceNo = dto.fileReferenceNo?.trim() || (await generateFileRef())

    // Reject duplicate file reference
    const existing = await prisma.customerFile.findUnique({ where: { fileReferenceNo } })
    if (existing) {
      throw new AppError('CONFLICT', `File reference ${fileReferenceNo} already exists.`)
    }

    const lspCents  = parseCents(dto.listedSellingPrice)
    const discCents = parseCents(dto.discountAmount)
    const nspCents  = parseCents(dto.netSellingPrice) || (lspCents - discCents)

    // Validate pricing
    if (nspCents < 0n) {
      throw new AppError('BUSINESS_RULE', 'Discount cannot exceed the listed selling price.')
    }
    if (nspCents !== lspCents - discCents) {
      throw new AppError(
        'BUSINESS_RULE',
        `Net selling price (${nspCents}) does not equal LSP (${lspCents}) minus discount (${discCents}).`,
      )
    }

    // Build checklist items — merge submitted statuses onto the full 29-item template
    const submittedMap = new Map(
      (dto.checklistItems ?? []).map(i => [i.no, i]),
    )

    const file = await prisma.customerFile.create({
      data: {
        fileReferenceNo,
        fullName:        dto.fullName,
        nicPassport:     dto.nicPassport,
        dob:             dto.dob,
        nationality:     dto.nationality,
        maritalStatus:   dto.maritalStatus,
        permanentAddress:      dto.permanentAddress,
        correspondenceAddress: dto.correspondenceAddress,
        mobileNo:        dto.mobileNo,
        email:           dto.email,
        occupation:      dto.occupation,
        employerBusiness:dto.employerBusiness,
        businessAddress: dto.businessAddress,
        monthlyIncome:   dto.monthlyIncome,
        sourceOfFunds:   dto.sourceOfFunds,
        kinName:         dto.kinName,
        kinRelationship: dto.kinRelationship,
        kinContact:      dto.kinContact,
        hasCoApplicant:  dto.hasCoApplicant,
        coApplicantData: dto.hasCoApplicant && dto.coApplicant
          ? (dto.coApplicant as object)
          : undefined,
        projectName:    dto.projectName,
        unitLotNo:      dto.unitLotNo,
        unitType:       dto.unitType,
        grossFloorArea: dto.grossFloorArea,
        listedSellingPriceCents:  lspCents,
        discountAmountCents:      discCents,
        netSellingPriceCents:     nspCents,
        listedSellingPriceDisplay: dto.listedSellingPrice,
        discountAmountDisplay:     dto.discountAmount,
        netSellingPriceDisplay:    dto.netSellingPrice,
        discountFormRef:           dto.discountFormRef,
        paymentMethod:   dto.paymentMethod as import('@prisma/client').$Enums.PaymentMethod,
        financialInstitution: dto.financialInstitution,
        loanAmountDisplay:    dto.loanAmountApproved,
        reservationAmountDisplay: dto.reservationAmount,
        reservationDate:  dto.reservationDate ? new Date(dto.reservationDate) : undefined,
        spAgreementNo:    dto.spAgreementNo,
        dateOfAgreement:  dto.dateOfAgreement ? new Date(dto.dateOfAgreement) : undefined,
        // FM-003 schedule
        payment10Mode: dto.payment10Mode,
        payment10Date: dto.payment10Date,
        payment20Mode: dto.payment20Mode,
        payment20Date: dto.payment20Date,
        payment70Mode: dto.payment70Mode,
        payment70Date: dto.payment70Date,
        // FM-005 schedule
        is10Mode:   dto.is10Mode,
        is10Amount: dto.is10Amount,
        is10Date:   dto.is10Date,
        is20Mode:   dto.is20Mode,
        is20Amount: dto.is20Amount,
        is20Date:   dto.is20Date,
        is70Mode:   dto.is70Mode,
        is70Amount: dto.is70Amount,
        is70Date:   dto.is70Date,
        // Additional terms
        additionalTermsHeading: dto.additionalTermsHeading,
        additionalTermsBody:    dto.additionalTermsBody,
        salesExecutiveName: dto.salesExecutiveName,
        compiledByName:     dto.compiledByName,
        requestDate:        dto.requestDate ? new Date(dto.requestDate) : new Date(),
        status:             'OPEN',
        createdById,
        checklistItems: {
          create: CHECKLIST_ITEMS.map(item => {
            const submitted = submittedMap.get(item.no)
            const received = submitted?.received === 'Y' ? 'YES'
                           : submitted?.received === 'N' ? 'NO'
                           : 'PENDING'
            return {
              itemNo:      item.no,
              section:     item.section,
              label:       item.label,
              applicableTo:item.applicableTo,
              received,
              dateReceived: submitted?.dateReceived ? new Date(submitted.dateReceived) : undefined,
            }
          }),
        },
      },
      include: { checklistItems: { orderBy: { itemNo: 'asc' } } },
    })

    return file
  },

  // ── LIST ──────────────────────────────────────────────────────────────────
  async list(params: {
    page?:    number
    pageSize?:number
    status?:  string
    q?:       string
    createdById?: string
  }) {
    const page     = params.page     ?? 1
    const pageSize = params.pageSize ?? 20
    const skip     = (page - 1) * pageSize

    type FileStatus = 'OPEN' | 'IN_REVIEW' | 'COMPLETE' | 'ARCHIVED'

    const where: {
      status?:      FileStatus
      createdById?: string
      OR?: Array<Record<string, { contains: string; mode: 'insensitive' }>>
    } = {
      ...(params.status      ? { status: params.status as FileStatus } : {}),
      ...(params.createdById ? { createdById: params.createdById }     : {}),
      ...(params.q ? {
        OR: [
          { fullName:        { contains: params.q, mode: 'insensitive' as const } },
          { nicPassport:     { contains: params.q, mode: 'insensitive' as const } },
          { projectName:     { contains: params.q, mode: 'insensitive' as const } },
          { unitLotNo:       { contains: params.q, mode: 'insensitive' as const } },
          { fileReferenceNo: { contains: params.q, mode: 'insensitive' as const } },
        ],
      } : {}),
    }

    const [files, total] = await prisma.$transaction([
      prisma.customerFile.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, fileReferenceNo: true, fullName: true, nicPassport: true,
          projectName: true, unitLotNo: true, status: true,
          netSellingPriceCents: true, netSellingPriceDisplay: true,
          paymentMethod: true, createdAt: true,
          _count: { select: { checklistItems: true } },
        },
      }),
      prisma.customerFile.count({ where }),
    ])

    return { files, total, page, pageSize }
  },

  // ── GET BY ID ─────────────────────────────────────────────────────────────
  async getById(id: string) {
    const file = await prisma.customerFile.findUnique({
      where: { id },
      include: { checklistItems: { orderBy: { itemNo: 'asc' } } },
    })
    if (!file) throw new AppError('NOT_FOUND', `Customer file ${id} not found.`)
    return file
  },

  // ── UPDATE CHECKLIST ──────────────────────────────────────────────────────
  async updateChecklist(id: string, dto: UpdateChecklistDto) {
    // Verify file exists
    await this.getById(id)

    await prisma.$transaction(
      dto.checklistItems.map(item => {
        const received = item.received === 'Y' ? 'YES'
                       : item.received === 'N' ? 'NO'
                       : 'PENDING'
        return prisma.customerFileItem.updateMany({
          where: { customerFileId: id, itemNo: item.no },
          data: {
            received,
            dateReceived: item.dateReceived ? new Date(item.dateReceived) : null,
            notes:        item.notes ?? undefined,
          },
        })
      }),
    )

    return this.getById(id)
  },

  // ── UPDATE STATUS ─────────────────────────────────────────────────────────
  async updateStatus(id: string, dto: UpdateStatusDto) {
    const file = await this.getById(id)

    // Business rule: can only mark COMPLETE if all required items received
    if (dto.status === 'COMPLETE') {
      const required = file.checklistItems.filter(
        (i: { applicableTo: string }) => i.applicableTo === 'All customers',
      )
      const missing = required.filter(
        (i: { received: string }) => i.received !== 'YES',
      )
      if (missing.length > 0) {
        throw new AppError(
          'BUSINESS_RULE',
          `Cannot complete: ${missing.length} required document(s) not yet received.`,
          missing.map((i: { itemNo: number; label: string }) => ({ itemNo: i.itemNo, label: i.label })),
        )
      }
    }

    return prisma.customerFile.update({
      where: { id },
      data: {
        status:      dto.status as 'OPEN' | 'IN_REVIEW' | 'COMPLETE' | 'ARCHIVED',
        completedAt: dto.status === 'COMPLETE' ? new Date() : undefined,
      },
      include: { checklistItems: { orderBy: { itemNo: 'asc' } } },
    })
  },

  // ── STATS (for dashboard KPI cards) ──────────────────────────────────────
  async stats(createdById?: string) {
    const base = createdById ? { createdById } : {}

    const [open, inReview, complete, archived, total] = await prisma.$transaction([
      prisma.customerFile.count({ where: { ...base, status: 'OPEN' } }),
      prisma.customerFile.count({ where: { ...base, status: 'IN_REVIEW' } }),
      prisma.customerFile.count({ where: { ...base, status: 'COMPLETE' } }),
      prisma.customerFile.count({ where: { ...base, status: 'ARCHIVED' } }),
      prisma.customerFile.count({ where: base }),
    ])

    // Completed this calendar month
    const monthStart = new Date()
    monthStart.setDate(1)
    monthStart.setHours(0, 0, 0, 0)
    const completedThisMonth = await prisma.customerFile.count({
      where: {
        ...base,
        status: 'COMPLETE',
        completedAt: { gte: monthStart },
      },
    })

    // Files with at least one required document not yet received (missing docs)
    const missingDocs = await prisma.customerFile.count({
      where: {
        ...base,
        status: { not: 'ARCHIVED' },
        checklistItems: {
          some: { applicableTo: 'All customers', received: 'PENDING' },
        },
      },
    })

    return { open, inReview, complete, archived, total, completedThisMonth, missingDocs }
  },

  // ── AUDIT LOG ─────────────────────────────────────────────────────────────
  async auditLog(params: { page?: number; pageSize?: number; q?: string }) {
    const page     = params.page     ?? 1
    const pageSize = params.pageSize ?? 20
    const skip     = (page - 1) * pageSize

    const where = {
      entityType: 'CustomerFile',
      ...(params.q ? {
        OR: [
          { entityId: { contains: params.q, mode: 'insensitive' as const } },
        ],
      } : {}),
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

  // ── DELETE ────────────────────────────────────────────────────────────────
  async delete(id: string) {
    await this.getById(id)
    await prisma.customerFile.delete({ where: { id } })
  },
}
