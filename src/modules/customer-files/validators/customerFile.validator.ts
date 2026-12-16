import { z } from 'zod'

const coApplicantSchema = z.object({
  fullName:    z.string().min(1),
  nicPassport: z.string().min(1),
  dob:         z.string().optional(),
  nationality: z.string().optional(),
  address:     z.string().optional(),
  contactNo:   z.string().optional(),
  email:       z.string().email().optional().or(z.literal('')),
  occupation:  z.string().optional(),
})

const checklistItemSchema = z.object({
  no:           z.number().int().min(1).max(29),
  received:     z.enum(['Y', 'N', '']).default(''),
  dateReceived: z.string().optional(),
})

export const createCustomerFileSchema = z.object({
  // Identity
  fullName:        z.string().min(1, 'Full name is required'),
  nicPassport:     z.string().min(1, 'NIC / Passport is required'),
  dob:             z.string().optional(),
  nationality:     z.string().optional(),
  maritalStatus:   z.string().optional(),

  // Contact
  permanentAddress:      z.string().optional(),
  correspondenceAddress: z.string().optional(),
  mobileNo:              z.string().min(1, 'Mobile number is required'),
  email:                 z.string().email().optional().or(z.literal('')),

  // Employment
  occupation:       z.string().optional(),
  employerBusiness: z.string().optional(),
  businessAddress:  z.string().optional(),
  monthlyIncome:    z.string().optional(),
  sourceOfFunds:    z.string().optional(),

  // NOK
  kinName:         z.string().optional(),
  kinRelationship: z.string().optional(),
  kinContact:      z.string().optional(),

  // Co-applicant
  hasCoApplicant: z.boolean().default(false),
  coApplicant:    coApplicantSchema.optional(),

  // Property
  projectName:    z.string().min(1, 'Project name is required'),
  unitLotNo:      z.string().min(1, 'Unit / Lot No. is required'),
  unitType:       z.string().optional(),
  grossFloorArea: z.string().optional(),

  // Pricing (display strings — service converts to cents)
  listedSellingPrice: z.string().min(1, 'Listed selling price is required'),
  discountAmount:     z.string().default('0'),
  netSellingPrice:    z.string().optional(),
  discountFormRef:    z.string().optional(),

  // Payment
  paymentMethod:        z.enum(['SMART_PAYMENT_PLAN', 'INTEREST_FREE_PAYMENT_PLAN', 'HYBRID_PAYMENT_PLAN', 'INVESTMENT_PLAN']),
  financialInstitution: z.string().optional(),
  loanAmountApproved:   z.string().optional(),

  // Reservation
  reservationAmount: z.string().optional(),
  reservationDate:   z.string().optional(),
  spAgreementNo:     z.string().optional(),
  dateOfAgreement:   z.string().optional(),

  // FM-003 schedule
  payment10Mode: z.enum(['date', 'attached']).optional(),
  payment10Date: z.string().optional(),
  payment20Mode: z.enum(['date', 'attached']).optional(),
  payment20Date: z.string().optional(),
  payment70Mode: z.enum(['date', 'attached']).optional(),
  payment70Date: z.string().optional(),

  // FM-005 instruction sheet schedule
  is10Mode:   z.enum(['manual', 'attached']).optional(),
  is10Amount: z.string().optional(),
  is10Date:   z.string().optional(),
  is20Mode:   z.enum(['manual', 'attached']).optional(),
  is20Amount: z.string().optional(),
  is20Date:   z.string().optional(),
  is70Mode:   z.enum(['manual', 'attached']).optional(),
  is70Amount: z.string().optional(),
  is70Date:   z.string().optional(),

  // FM-003 page 2 additional terms
  additionalTermsHeading: z.string().optional(),
  additionalTermsBody:    z.string().optional(),

  // Admin
  salesExecutiveName: z.string().optional(),
  compiledByName:     z.string().optional(),
  fileReferenceNo:    z.string().optional(),
  requestDate:        z.string().optional(),

  // Checklist
  checklistItems: z.array(checklistItemSchema).optional(),
})

export const updateChecklistSchema = z.object({
  checklistItems: z.array(
    z.object({
      no:           z.number().int().min(1).max(29),
      received:     z.enum(['Y', 'N', '']),
      dateReceived: z.string().optional(),
      notes:        z.string().optional(),
    }),
  ),
})

export const updateStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'COMPLETE', 'ARCHIVED']),
})

export type CreateCustomerFileDto = z.infer<typeof createCustomerFileSchema>
export type UpdateChecklistDto    = z.infer<typeof updateChecklistSchema>
export type UpdateStatusDto       = z.infer<typeof updateStatusSchema>
