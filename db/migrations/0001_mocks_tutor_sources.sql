CREATE TABLE "mock_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mock_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"number" text NOT NULL,
	"source" text NOT NULL,
	"source_question_id" uuid,
	"source_label" text,
	"topic_id" uuid,
	"question" text NOT NULL,
	"question_type" text NOT NULL,
	"marks" real NOT NULL,
	"marking_guide" jsonb NOT NULL,
	"answer" text DEFAULT '' NOT NULL,
	"awarded" real,
	"feedback" jsonb
);
--> statement-breakpoint
CREATE TABLE "mock_papers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"title" text NOT NULL,
	"mode" text NOT NULL,
	"focus" text,
	"duration_minutes" integer NOT NULL,
	"total_marks" real NOT NULL,
	"based_on_paper_id" uuid,
	"based_on_label" text,
	"status" text DEFAULT 'ready' NOT NULL,
	"started_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"score" real,
	"summary" jsonb,
	"model" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"content" jsonb NOT NULL,
	"language" text NOT NULL,
	"model" text,
	"prompt_version" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "university" text;--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "held_on" date;--> statement-breakpoint
ALTER TABLE "mock_items" ADD CONSTRAINT "mock_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_items" ADD CONSTRAINT "mock_items_mock_id_mock_papers_id_fk" FOREIGN KEY ("mock_id") REFERENCES "public"."mock_papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_items" ADD CONSTRAINT "mock_items_source_question_id_questions_id_fk" FOREIGN KEY ("source_question_id") REFERENCES "public"."questions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_items" ADD CONSTRAINT "mock_items_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_papers" ADD CONSTRAINT "mock_papers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_papers" ADD CONSTRAINT "mock_papers_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_papers" ADD CONSTRAINT "mock_papers_based_on_paper_id_papers_id_fk" FOREIGN KEY ("based_on_paper_id") REFERENCES "public"."papers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solutions" ADD CONSTRAINT "solutions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mock_items_mock_idx" ON "mock_items" USING btree ("mock_id","position");--> statement-breakpoint
CREATE INDEX "mock_papers_user_course_idx" ON "mock_papers" USING btree ("user_id","course_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "solutions_target_idx" ON "solutions" USING btree ("user_id","target_type","target_id","language");