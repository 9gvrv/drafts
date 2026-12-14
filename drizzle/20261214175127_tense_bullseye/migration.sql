CREATE TABLE "drafts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "drafts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drafts_title_check" CHECK (((char_length(title) >= 1) AND (char_length(title) <= 200)))
);
--> statement-breakpoint
CREATE INDEX "drafts_created_at_idx" ON "drafts" ("created_at" DESC);