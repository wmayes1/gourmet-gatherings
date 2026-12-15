-- People who may sign in. Hosts come from HOST_EMAILS; everyone else is invited by a host.
CREATE TABLE player (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  picture TEXT,
  role TEXT NOT NULL DEFAULT 'player',      -- host | player | removed
  invited_by TEXT,
  created_at TEXT NOT NULL,
  last_seen_at TEXT
);
CREATE TABLE session (
  token_hash TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES player(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE game (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby',     -- lobby | playing | finished
  created_by TEXT NOT NULL REFERENCES player(id),
  chefs INTEGER NOT NULL DEFAULT 1,         -- 0 = first game, no chef abilities
  setup TEXT,                               -- the engine's setup options, once started (players, seed, chefs, firstPlayer)
  state TEXT,                               -- the current engine state (a cache: setup + log rebuilds it)
  rules TEXT NOT NULL DEFAULT '0.2',
  created_at TEXT NOT NULL,
  started_at TEXT,
  finished_at TEXT
);
CREATE TABLE seat (
  game_id TEXT NOT NULL REFERENCES game(id) ON DELETE CASCADE,
  seat INTEGER NOT NULL,
  player_id TEXT REFERENCES player(id),     -- null for a practice bot
  bot INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (game_id, seat)
);
CREATE UNIQUE INDEX seat_player ON seat (game_id, player_id) WHERE player_id IS NOT NULL;
-- Append-only. Undo and host adjustments are rows too; nothing is ever edited or removed.
CREATE TABLE action_log (
  game_id TEXT NOT NULL REFERENCES game(id) ON DELETE CASCADE,
  n INTEGER NOT NULL,
  at TEXT NOT NULL,
  player_id TEXT,                           -- who sent it (null for a bot)
  seat INTEGER,                             -- the seat it acts for
  action TEXT NOT NULL,                     -- JSON
  events TEXT NOT NULL DEFAULT '[]',        -- JSON: what happened, for the feed
  hash TEXT NOT NULL,                       -- hash of the state after it
  PRIMARY KEY (game_id, n)
);
CREATE TABLE review (
  game_id TEXT NOT NULL REFERENCES game(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES player(id),
  at TEXT NOT NULL,
  answers TEXT NOT NULL,                    -- JSON
  PRIMARY KEY (game_id, player_id)
);
