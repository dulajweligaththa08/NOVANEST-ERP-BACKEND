UPDATE "CustomerFile"
SET "paymentMethod" = 'SMART_PAYMENT_PLAN'
WHERE "paymentMethod" IN ('CASH', 'BANK_LOAN', 'EASY_PAYMENT_PLAN');
