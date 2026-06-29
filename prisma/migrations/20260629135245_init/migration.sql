-- CreateEnum
CREATE TYPE "ConnectionType" AS ENUM ('role', 'keys');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "AccountRole" AS ENUM ('distributor_pma', 'partner_pma', 'customer_org', 'linked_account');

-- CreateEnum
CREATE TYPE "DirectorySource" AS ENUM ('auto_chain', 'auto_cur', 'manual');

-- CreateEnum
CREATE TYPE "BillingView" AS ENUM ('my', 'showback');

-- CreateEnum
CREATE TYPE "CurHealth" AS ENUM ('healthy', 'unhealthy', 'pending');

-- CreateTable
CREATE TABLE "onboarded_account" (
    "id" UUID NOT NULL,
    "account_id" CHAR(12) NOT NULL,
    "alias" TEXT,
    "country" TEXT NOT NULL,
    "connection_type" "ConnectionType" NOT NULL,
    "ro_role_arn" TEXT,
    "provisioning_role_arn" TEXT,
    "external_id" TEXT,
    "secret_ref" TEXT,
    "status" "AccountStatus" NOT NULL DEFAULT 'active',
    "last_validated_at" TIMESTAMP(3),
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarded_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationship_cache" (
    "id" UUID NOT NULL,
    "onboarded_account_id" UUID NOT NULL,
    "transfer_id" TEXT NOT NULL,
    "source_account_id" CHAR(12) NOT NULL,
    "source_account_email" TEXT,
    "transfer_name" TEXT,
    "status" TEXT NOT NULL,
    "start_ts" TIMESTAMP(3),
    "end_ts" TIMESTAMP(3),
    "type" TEXT NOT NULL DEFAULT 'BILLING',
    "fetched_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "relationship_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_cache" (
    "id" UUID NOT NULL,
    "onboarded_account_id" UUID NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "invoice_type" TEXT,
    "account_id" CHAR(12) NOT NULL,
    "bill_source_accounts" JSONB NOT NULL,
    "billing_year" INTEGER NOT NULL,
    "billing_month" INTEGER NOT NULL,
    "issued_date" TIMESTAMP(3),
    "due_date" TIMESTAMP(3),
    "total_base_amount" DECIMAL(20,6),
    "base_currency" VARCHAR(3),
    "total_payment_amount" DECIMAL(20,6),
    "payment_currency" VARCHAR(3),
    "amount_breakdown" JSONB,
    "fetched_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL,
    "operator" TEXT NOT NULL,
    "onboarded_account_id" UUID,
    "action" TEXT NOT NULL,
    "request_id" TEXT,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "outcome" TEXT,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_directory" (
    "account_id" CHAR(12) NOT NULL,
    "role" "AccountRole" NOT NULL,
    "parent_account_id" CHAR(12),
    "country" TEXT,
    "partner_name" TEXT,
    "customer_name" TEXT,
    "friendly_label" TEXT,
    "source" "DirectorySource" NOT NULL,
    "mapped_by" TEXT,
    "mapped_at" TIMESTAMP(3),
    "needs_review" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "account_directory_pkey" PRIMARY KEY ("account_id")
);

-- CreateTable
CREATE TABLE "cur_export" (
    "id" UUID NOT NULL,
    "onboarded_account_id" UUID NOT NULL,
    "export_arn" TEXT,
    "export_name" TEXT,
    "billing_view" "BillingView" NOT NULL,
    "billing_view_arn" TEXT,
    "s3_bucket" TEXT,
    "s3_prefix" TEXT,
    "region" TEXT NOT NULL DEFAULT 'us-east-1',
    "health" "CurHealth" NOT NULL DEFAULT 'pending',
    "last_delivery_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cur_export_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cur_line_item" (
    "id" UUID NOT NULL,
    "onboarded_account_id" UUID NOT NULL,
    "billing_year" INTEGER NOT NULL,
    "billing_month" INTEGER NOT NULL,
    "bill_payer_account_id" CHAR(12) NOT NULL,
    "usage_account_id" CHAR(12) NOT NULL,
    "charge_type" TEXT NOT NULL,
    "unblended_cost" DECIMAL(20,6) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,

    CONSTRAINT "cur_line_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cost_margin_cache" (
    "id" UUID NOT NULL,
    "onboarded_account_id" UUID NOT NULL,
    "source_account_id" CHAR(12) NOT NULL,
    "billing_year" INTEGER NOT NULL,
    "billing_month" INTEGER NOT NULL,
    "gross_usage_cost" DECIMAL(20,6),
    "net_cost" DECIMAL(20,6),
    "discount_amount" DECIMAL(20,6),
    "discount_pct" DECIMAL(8,4),
    "currency" VARCHAR(3),
    "charge_type_breakdown" JSONB,
    "fetched_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cost_margin_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "onboarded_account_account_id_key" ON "onboarded_account"("account_id");

-- CreateIndex
CREATE INDEX "relationship_cache_source_account_id_idx" ON "relationship_cache"("source_account_id");

-- CreateIndex
CREATE INDEX "relationship_cache_status_idx" ON "relationship_cache"("status");

-- CreateIndex
CREATE UNIQUE INDEX "relationship_cache_onboarded_account_id_transfer_id_key" ON "relationship_cache"("onboarded_account_id", "transfer_id");

-- CreateIndex
CREATE INDEX "invoice_cache_billing_year_billing_month_idx" ON "invoice_cache"("billing_year", "billing_month");

-- CreateIndex
CREATE INDEX "invoice_cache_account_id_idx" ON "invoice_cache"("account_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_cache_onboarded_account_id_invoice_id_key" ON "invoice_cache"("onboarded_account_id", "invoice_id");

-- CreateIndex
CREATE INDEX "audit_log_onboarded_account_id_idx" ON "audit_log"("onboarded_account_id");

-- CreateIndex
CREATE INDEX "audit_log_ts_idx" ON "audit_log"("ts");

-- CreateIndex
CREATE INDEX "account_directory_parent_account_id_idx" ON "account_directory"("parent_account_id");

-- CreateIndex
CREATE INDEX "account_directory_partner_name_idx" ON "account_directory"("partner_name");

-- CreateIndex
CREATE INDEX "account_directory_customer_name_idx" ON "account_directory"("customer_name");

-- CreateIndex
CREATE INDEX "account_directory_needs_review_idx" ON "account_directory"("needs_review");

-- CreateIndex
CREATE UNIQUE INDEX "cur_export_onboarded_account_id_billing_view_key" ON "cur_export"("onboarded_account_id", "billing_view");

-- CreateIndex
CREATE INDEX "cur_line_item_onboarded_account_id_billing_year_billing_mon_idx" ON "cur_line_item"("onboarded_account_id", "billing_year", "billing_month");

-- CreateIndex
CREATE INDEX "cur_line_item_usage_account_id_idx" ON "cur_line_item"("usage_account_id");

-- CreateIndex
CREATE INDEX "cur_line_item_charge_type_idx" ON "cur_line_item"("charge_type");

-- CreateIndex
CREATE UNIQUE INDEX "cost_margin_cache_onboarded_account_id_source_account_id_bi_key" ON "cost_margin_cache"("onboarded_account_id", "source_account_id", "billing_year", "billing_month");

-- AddForeignKey
ALTER TABLE "relationship_cache" ADD CONSTRAINT "relationship_cache_onboarded_account_id_fkey" FOREIGN KEY ("onboarded_account_id") REFERENCES "onboarded_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_cache" ADD CONSTRAINT "invoice_cache_onboarded_account_id_fkey" FOREIGN KEY ("onboarded_account_id") REFERENCES "onboarded_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_onboarded_account_id_fkey" FOREIGN KEY ("onboarded_account_id") REFERENCES "onboarded_account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_directory" ADD CONSTRAINT "account_directory_parent_account_id_fkey" FOREIGN KEY ("parent_account_id") REFERENCES "account_directory"("account_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cur_export" ADD CONSTRAINT "cur_export_onboarded_account_id_fkey" FOREIGN KEY ("onboarded_account_id") REFERENCES "onboarded_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cur_line_item" ADD CONSTRAINT "cur_line_item_onboarded_account_id_fkey" FOREIGN KEY ("onboarded_account_id") REFERENCES "onboarded_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cost_margin_cache" ADD CONSTRAINT "cost_margin_cache_onboarded_account_id_fkey" FOREIGN KEY ("onboarded_account_id") REFERENCES "onboarded_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
