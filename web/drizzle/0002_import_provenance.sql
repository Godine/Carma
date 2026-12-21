CREATE TABLE "imports" (
	"id" serial PRIMARY KEY NOT NULL,
	"ran_at" timestamp with time zone DEFAULT now() NOT NULL,
	"summary" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "models" ADD COLUMN "import_id" integer;--> statement-breakpoint
ALTER TABLE "outlets" ADD COLUMN "import_id" integer;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "import_id" integer;--> statement-breakpoint
ALTER TABLE "models" ADD CONSTRAINT "models_import_id_imports_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."imports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_import_id_imports_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."imports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_import_id_imports_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."imports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "models" ADD CONSTRAINT "models_price_has_date" CHECK ("models"."price_mad" IS NULL OR "models"."price_checked_on" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_real_have_website" CHECK ("outlets"."is_sample" OR "outlets"."website" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_real_have_source" CHECK ("reviews"."is_sample" OR ("reviews"."url" IS NOT NULL AND "reviews"."published_on" IS NOT NULL));