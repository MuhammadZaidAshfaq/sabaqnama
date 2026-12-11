ALTER TABLE "users" ADD COLUMN "study_level" text DEFAULT 'university' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "board_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "class_grade" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "group_id" text;