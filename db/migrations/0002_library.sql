CREATE TABLE "library_papers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"uploader_id" uuid,
	"level" text NOT NULL,
	"class_grade" integer,
	"subject_id" text NOT NULL,
	"board_id" text,
	"year" integer NOT NULL,
	"session" text NOT NULL,
	"paper_code" text DEFAULT '' NOT NULL,
	"visibility" text NOT NULL,
	"status" text DEFAULT 'processing' NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"report_count" integer DEFAULT 0 NOT NULL,
	"files" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"question_count" integer DEFAULT 0 NOT NULL,
	"total_marks" real,
	"legibility" text,
	"model" text,
	"prompt_version" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "library_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"library_paper_id" uuid NOT NULL,
	"number" text NOT NULL,
	"text" text NOT NULL,
	"marks" real,
	"question_type" text NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "library_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"library_paper_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "library_paper_id" uuid;--> statement-breakpoint
ALTER TABLE "library_papers" ADD CONSTRAINT "library_papers_uploader_id_users_id_fk" FOREIGN KEY ("uploader_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_questions" ADD CONSTRAINT "library_questions_library_paper_id_library_papers_id_fk" FOREIGN KEY ("library_paper_id") REFERENCES "public"."library_papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_reports" ADD CONSTRAINT "library_reports_library_paper_id_library_papers_id_fk" FOREIGN KEY ("library_paper_id") REFERENCES "public"."library_papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_reports" ADD CONSTRAINT "library_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "library_slot_idx" ON "library_papers" USING btree ("level","subject_id","board_id","class_grade","year");--> statement-breakpoint
CREATE INDEX "library_uploader_idx" ON "library_papers" USING btree ("uploader_id");--> statement-breakpoint
CREATE INDEX "library_questions_paper_idx" ON "library_questions" USING btree ("library_paper_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "library_reports_unique" ON "library_reports" USING btree ("library_paper_id","user_id");--> statement-breakpoint
ALTER TABLE "papers" ADD CONSTRAINT "papers_library_paper_id_library_papers_id_fk" FOREIGN KEY ("library_paper_id") REFERENCES "public"."library_papers"("id") ON DELETE set null ON UPDATE no action;