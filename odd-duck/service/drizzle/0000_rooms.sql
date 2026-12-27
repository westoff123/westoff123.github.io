CREATE TABLE rooms (
  code TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  data TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX rooms_expire ON rooms(expires);
