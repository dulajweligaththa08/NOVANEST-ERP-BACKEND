-- Rename existing PaymentMethod enum values to new names
-- Step 1: Add new enum values
--ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'SMART_PAYMENT_PLAN';
--ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'INTEREST_FREE_PAYMENT_PLAN';
--ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'HYBRID_PAYMENT_PLAN';
--ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'INVESTMENT_PLAN';

-- Step 2: Migrate existing rows to a new default
UPDATE "CustomerFile"
SET "paymentMethod" = 'SMART_PAYMENT_PLAN'
WHERE "paymentMethod" IN ('CASH', 'BANK_LOAN', 'EASY_PAYMENT_PLAN');
