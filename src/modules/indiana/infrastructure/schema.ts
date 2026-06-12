import {
  pgTable, text, integer, doublePrecision,
  timestamp, jsonb, primaryKey,
} from 'drizzle-orm/pg-core';

export const hunts = pgTable('hunts', {
  id:          text('id').primaryKey(),
  title:       text('title').notNull(),
  description: text('description').notNull(),
  status:      text('status').notNull(),
  clueIds:     jsonb('clue_ids').notNull().$type<string[]>(),
  createdAt:   timestamp('created_at').notNull(),
});

export const clues = pgTable('clues', {
  id:              text('id').primaryKey(),
  huntId:          text('hunt_id').notNull().references(() => hunts.id, { onDelete: 'cascade' }),
  title:           text('title').notNull(),
  description:     text('description').notNull(),
  type:            text('type').notNull(),
  answer:          text('answer').notNull(),
  points:          integer('points').notNull(),
  order:           integer('order').notNull(),
  hint:            text('hint'),
  locationName:    text('location_name'),
  gpsLat:          doublePrecision('gps_lat'),
  gpsLng:          doublePrecision('gps_lng'),
  gpsRadiusMeters: integer('gps_radius_meters'),
});

export const players = pgTable('players', {
  id:        text('id').primaryKey(),
  name:      text('name').notNull(),
  email:     text('email').notNull().unique(),
  createdAt: timestamp('created_at').notNull(),
});

export const huntSessions = pgTable('hunt_sessions', {
  id:               text('id').primaryKey(),
  huntId:           text('hunt_id').notNull().references(() => hunts.id, { onDelete: 'cascade' }),
  playerId:         text('player_id').notNull().references(() => players.id, { onDelete: 'cascade' }),
  playerName:       text('player_name').notNull(),
  status:           text('status').notNull(),
  completedClueIds: jsonb('completed_clue_ids').notNull().$type<string[]>(),
  totalPoints:      integer('total_points').notNull(),
  startedAt:        timestamp('started_at').notNull(),
  completedAt:      timestamp('completed_at'),
});

export const rewards = pgTable('rewards', {
  id:                  text('id').primaryKey(),
  huntId:              text('hunt_id').notNull().references(() => hunts.id, { onDelete: 'cascade' }),
  name:                text('name').notNull(),
  description:         text('description').notNull(),
  type:                text('type').notNull(),
  pointsRequired:      integer('points_required').notNull(),
  code:                text('code'),
  claimedBySessionIds: jsonb('claimed_by_session_ids').notNull().$type<string[]>(),
  createdAt:           timestamp('created_at').notNull(),
});

export const wrongAttempts = pgTable('wrong_attempts', {
  sessionId: text('session_id').notNull(),
  clueId:    text('clue_id').notNull(),
  count:     integer('count').notNull().default(0),
}, (t) => [
  primaryKey({ columns: [t.sessionId, t.clueId] }),
]);
