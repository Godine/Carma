ALTER TYPE "public"."fuel" ADD VALUE 'hybride_rechargeable' BEFORE 'electrique';--> statement-breakpoint
ALTER TABLE "models" ADD COLUMN "fuel" "fuel" DEFAULT 'essence' NOT NULL;--> statement-breakpoint
ALTER TABLE "models" ADD COLUMN "electric_range_km" smallint;