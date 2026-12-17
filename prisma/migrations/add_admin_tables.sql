-- Migration: add_admin_tables
-- Adds RoleVisibility and SystemSetting tables for the Admin section.

-- ── RoleVisibility ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "RoleVisibility" (
  "id"        TEXT    NOT NULL,
  "roleId"    TEXT    NOT NULL,
  "scope"     TEXT    NOT NULL,
  "moduleKey" TEXT    NOT NULL,
  "context"   TEXT    NOT NULL DEFAULT '',
  "visible"   BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "RoleVisibility_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RoleVisibility_roleId_fkey"
    FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE
);

-- Unique index covering the natural key (context is never NULL now — defaults to '')
CREATE UNIQUE INDEX IF NOT EXISTS "RoleVisibility_roleId_scope_moduleKey_context_key"
  ON "RoleVisibility" ("roleId", "scope", "moduleKey", "context");

CREATE INDEX IF NOT EXISTS "RoleVisibility_roleId_idx"
  ON "RoleVisibility" ("roleId");

-- ── SystemSetting ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "SystemSetting" (
  "key"         TEXT        NOT NULL,
  "value"       JSONB       NOT NULL,
  "updatedAt"   TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedById" TEXT,
  CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("key")
);

-- ── Default system settings seed ───────────────────────────────────────────────
INSERT INTO "SystemSetting" ("key", "value", "updatedAt") VALUES
  ('smtp.host',             '"smtp.example.com"',              now()),
  ('smtp.port',             '587',                             now()),
  ('smtp.user',             '""',                              now()),
  ('smtp.secure',           'false',                           now()),
  ('smtp.fromName',         '"NovaNest ERP"',                  now()),
  ('smtp.fromEmail',        '"erp@novanest.lk"',               now()),
  ('storage.provider',      '"cloudinary"',                    now()),
  ('storage.cloudName',     '""',                              now()),
  ('storage.apiKey',        '""',                              now()),
  ('storage.apiSecret',     '""',                              now()),
  ('rateLimit.windowMs',    '900000',                          now()),
  ('rateLimit.max',         '100',                             now()),
  ('branding.companyName',  '"NovaNest Properties (Pvt) Ltd"', now()),
  ('branding.logoUrl',      '"/logo.png"',                     now()),
  ('branding.primaryColor', '"#2563eb"',                       now())
ON CONFLICT ("key") DO NOTHING;
