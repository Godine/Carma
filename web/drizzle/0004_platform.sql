CREATE TYPE "public"."fuel" AS ENUM('essence', 'diesel', 'hybride', 'electrique');--> statement-breakpoint
CREATE TYPE "public"."lead_kind" AS ENUM('offre_neuf', 'contact_annonce');--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('nouveau', 'contacte', 'clos');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('pending', 'published', 'rejected', 'sold');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('brouillon', 'approuve', 'rejete', 'publie');--> statement-breakpoint
CREATE TYPE "public"."seller_type" AS ENUM('particulier', 'professionnel');--> statement-breakpoint
CREATE TYPE "public"."social_platform" AS ENUM('instagram', 'facebook', 'tiktok');--> statement-breakpoint
CREATE TYPE "public"."transmission" AS ENUM('manuelle', 'automatique');--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" "lead_kind" NOT NULL,
	"model_slug" text,
	"listing_id" integer,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"city" text,
	"message" text,
	"consent_at" timestamp with time zone NOT NULL,
	"status" "lead_status" DEFAULT 'nouveau' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" serial PRIMARY KEY NOT NULL,
	"family" text NOT NULL,
	"make" text NOT NULL,
	"model" text NOT NULL,
	"version" text,
	"year" smallint NOT NULL,
	"mileage_km" integer NOT NULL,
	"fuel" "fuel" NOT NULL,
	"transmission" "transmission" NOT NULL,
	"city" text NOT NULL,
	"price_mad" integer NOT NULL,
	"seller_type" "seller_type" NOT NULL,
	"seller_name" text,
	"seller_phone" text,
	"seller_email" text,
	"description" text,
	"status" "listing_status" DEFAULT 'pending' NOT NULL,
	"posted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	CONSTRAINT "listings_year_range" CHECK ("listings"."year" BETWEEN 1980 AND 2100),
	CONSTRAINT "listings_mileage_non_negative" CHECK ("listings"."mileage_km" >= 0),
	CONSTRAINT "listings_price_positive" CHECK ("listings"."price_mad" > 0)
);
--> statement-breakpoint
CREATE TABLE "social_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"platform" "social_platform" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"hashtags" text[] DEFAULT '{}'::text[] NOT NULL,
	"link" text,
	"generator" text NOT NULL,
	"status" "post_status" DEFAULT 'brouillon' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"is_sample" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_model_slug_models_slug_fk" FOREIGN KEY ("model_slug") REFERENCES "public"."models"("slug") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "leads_created_idx" ON "leads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "listings_family_idx" ON "listings" USING btree ("family","status");--> statement-breakpoint
CREATE INDEX "listings_posted_idx" ON "listings" USING btree ("posted_at");--> statement-breakpoint
CREATE INDEX "social_posts_status_idx" ON "social_posts" USING btree ("status","created_at");