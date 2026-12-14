CREATE TABLE "post_images" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "post_images_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"post_id" integer NOT NULL,
	"image_url" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX "post_images_post_id_idx" ON "post_images" ("post_id","position");--> statement-breakpoint
ALTER TABLE "post_images" ADD CONSTRAINT "post_images_post_id_drafts_id_fkey" FOREIGN KEY ("post_id") REFERENCES "drafts"("id") ON DELETE CASCADE;