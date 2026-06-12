CREATE TABLE "clues" (
	"id" text PRIMARY KEY NOT NULL,
	"hunt_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"type" text NOT NULL,
	"answer" text NOT NULL,
	"points" integer NOT NULL,
	"order" integer NOT NULL,
	"hint" text,
	"location_name" text,
	"gps_lat" double precision,
	"gps_lng" double precision,
	"gps_radius_meters" integer
);
--> statement-breakpoint
CREATE TABLE "hunt_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"hunt_id" text NOT NULL,
	"player_id" text NOT NULL,
	"player_name" text NOT NULL,
	"status" text NOT NULL,
	"completed_clue_ids" jsonb NOT NULL,
	"total_points" integer NOT NULL,
	"started_at" timestamp NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "hunts" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"status" text NOT NULL,
	"clue_ids" jsonb NOT NULL,
	"created_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "players_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "rewards" (
	"id" text PRIMARY KEY NOT NULL,
	"hunt_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"type" text NOT NULL,
	"points_required" integer NOT NULL,
	"code" text,
	"claimed_by_session_ids" jsonb NOT NULL,
	"created_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wrong_attempts" (
	"session_id" text NOT NULL,
	"clue_id" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "wrong_attempts_session_id_clue_id_pk" PRIMARY KEY("session_id","clue_id")
);
--> statement-breakpoint
ALTER TABLE "clues" ADD CONSTRAINT "clues_hunt_id_hunts_id_fk" FOREIGN KEY ("hunt_id") REFERENCES "public"."hunts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_sessions" ADD CONSTRAINT "hunt_sessions_hunt_id_hunts_id_fk" FOREIGN KEY ("hunt_id") REFERENCES "public"."hunts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_sessions" ADD CONSTRAINT "hunt_sessions_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rewards" ADD CONSTRAINT "rewards_hunt_id_hunts_id_fk" FOREIGN KEY ("hunt_id") REFERENCES "public"."hunts"("id") ON DELETE cascade ON UPDATE no action;