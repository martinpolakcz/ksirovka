ALTER TABLE "score_profiles" ADD COLUMN "public_code" text;--> statement-breakpoint
UPDATE "score_profiles"
SET "public_code" = substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)
WHERE "public_code" IS NULL;--> statement-breakpoint
ALTER TABLE "score_profiles" ALTER COLUMN "public_code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "score_profiles" ALTER COLUMN "public_code" SET DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);--> statement-breakpoint
ALTER TABLE "score_profiles" ADD CONSTRAINT "score_profiles_public_code_unique" UNIQUE("public_code");
