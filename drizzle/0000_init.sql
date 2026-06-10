CREATE TYPE "public"."payout_status" AS ENUM('na', 'pending', 'done', 'disputed');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('operator', 'founder', 'finance', 'admin');--> statement-breakpoint
CREATE TYPE "public"."sale_stage" AS ENUM('shortlisted', 'pitched', 'date_locked', 'prep_done', 'live_done', 'post_sale_done', 'payout_done', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."seller_stage" AS ENUM('lead', 'contacted', 'interested', 'date_locked', 'active', 'recurring', 'done', 'churned', 'denied');--> statement-breakpoint
CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sale_id" uuid,
	"seller_id" uuid,
	"actor_user_id" uuid,
	"action" text NOT NULL,
	"detail" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flash_sales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fs_number" serial NOT NULL,
	"seller_id" uuid NOT NULL,
	"poc_user_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"duration_min" integer DEFAULT 90 NOT NULL,
	"stage" "sale_stage" DEFAULT 'date_locked' NOT NULL,
	"stream_ids" text[],
	"customer_discount_pct" numeric(5, 2),
	"seller_borne_pct" numeric(5, 2),
	"cap_inr" integer,
	"payout_status" "payout_status" DEFAULT 'na' NOT NULL,
	"prep_banner_done" boolean DEFAULT false NOT NULL,
	"prep_scheduled_live_done" boolean DEFAULT false NOT NULL,
	"prep_clevertap_done" boolean DEFAULT false NOT NULL,
	"prep_wa_broadcast_done" boolean DEFAULT false NOT NULL,
	"linkrunner_url" text,
	"orders_count" integer,
	"net_gmv_inr" integer,
	"notes" text,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "flash_sales_fs_number_unique" UNIQUE("fs_number")
);
--> statement-breakpoint
CREATE TABLE "sellers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"owner_user_id" uuid,
	"stage" "seller_stage" DEFAULT 'lead' NOT NULL,
	"location" text,
	"avg_price_inr" integer,
	"contact_handle" text,
	"last_contact_at" date,
	"next_followup_at" date,
	"notes" text,
	"repeat_cadence" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sellers_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text,
	"role" "role" DEFAULT 'operator' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_sale_id_flash_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."flash_sales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_seller_id_sellers_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."sellers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flash_sales" ADD CONSTRAINT "flash_sales_seller_id_sellers_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."sellers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flash_sales" ADD CONSTRAINT "flash_sales_poc_user_id_users_id_fk" FOREIGN KEY ("poc_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flash_sales" ADD CONSTRAINT "flash_sales_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sellers" ADD CONSTRAINT "sellers_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;