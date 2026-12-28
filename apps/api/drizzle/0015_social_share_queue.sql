CREATE TABLE "social_network_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"facebook_enabled" boolean DEFAULT false NOT NULL,
	"instagram_enabled" boolean DEFAULT false NOT NULL,
	"facebook_page_id" text,
	"instagram_account_id" text,
	"access_token_ciphertext" text,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_share_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"round_id" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"last_error" text,
	"facebook_post_id" text,
	"instagram_post_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"decided_at" timestamp,
	CONSTRAINT "score_share_queue_round_id_unique" UNIQUE("round_id")
);
--> statement-breakpoint
ALTER TABLE "score_share_queue" ADD CONSTRAINT "score_share_queue_round_id_score_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."score_rounds"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "score_share_queue_status_idx" ON "score_share_queue" USING btree ("status");
