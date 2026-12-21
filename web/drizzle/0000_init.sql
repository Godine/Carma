CREATE TYPE "public"."segment" AS ENUM('citadine', 'berline', 'suv');--> statement-breakpoint
CREATE TABLE "models" (
	"slug" text PRIMARY KEY NOT NULL,
	"make" text NOT NULL,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"segment" "segment" NOT NULL,
	"engine" text NOT NULL,
	"power_hp" smallint NOT NULL,
	"gearbox" text NOT NULL,
	"boot_litres" smallint NOT NULL,
	"euro_ncap_stars" smallint,
	"euro_ncap_year" smallint,
	"price_mad" integer,
	"price_checked_on" date,
	"warranty" text,
	"pros" text[] DEFAULT '{}'::text[] NOT NULL,
	"cons" text[] DEFAULT '{}'::text[] NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "models_ncap_range" CHECK ("models"."euro_ncap_stars" IS NULL OR "models"."euro_ncap_stars" BETWEEN 0 AND 5),
	CONSTRAINT "models_price_positive" CHECK ("models"."price_mad" IS NULL OR "models"."price_mad" > 0)
);
--> statement-breakpoint
CREATE TABLE "outlets" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"country" text NOT NULL,
	"scale_max" smallint NOT NULL,
	"scale_label" text NOT NULL,
	"website" text,
	"is_sample" boolean DEFAULT false NOT NULL,
	CONSTRAINT "outlets_scale_max_positive" CHECK ("outlets"."scale_max" > 0)
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"outlet_id" text NOT NULL,
	"model_slug" text NOT NULL,
	"score" numeric(5, 2) NOT NULL,
	"url" text,
	"published_on" date,
	"is_sample" boolean DEFAULT false NOT NULL,
	CONSTRAINT "reviews_outlet_id_model_slug_pk" PRIMARY KEY("outlet_id","model_slug"),
	CONSTRAINT "reviews_score_non_negative" CHECK ("reviews"."score" >= 0)
);
--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_outlet_id_outlets_id_fk" FOREIGN KEY ("outlet_id") REFERENCES "public"."outlets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_model_slug_models_slug_fk" FOREIGN KEY ("model_slug") REFERENCES "public"."models"("slug") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "models_segment_idx" ON "models" USING btree ("segment");--> statement-breakpoint
CREATE INDEX "reviews_model_idx" ON "reviews" USING btree ("model_slug");