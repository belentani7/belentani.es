-- schema.sql — Perfil integro belentani.es (SQLite 3, stdlib)
-- Fuente: python3 -m tools.perfil build
-- Nota: este archivo vive en tools/perfil/ (no en public/); shield-audit solo
-- audita .next/static y public.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS artist (
  id             INTEGER PRIMARY KEY CHECK (id = 1),
  name           TEXT,
  alternate_name TEXT,
  url            TEXT,
  description    TEXT,
  genre          TEXT,
  same_as        TEXT
);

CREATE TABLE IF NOT EXISTS routes (
  route       TEXT PRIMARY KEY,
  source_file TEXT NOT NULL,
  grp         TEXT NOT NULL DEFAULT '',
  is_api      INTEGER NOT NULL DEFAULT 0,
  is_dynamic  INTEGER NOT NULL DEFAULT 0,
  uses_webgl  INTEGER NOT NULL DEFAULT 0,
  lines       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS systems (
  id     TEXT PRIMARY KEY,
  name   TEXT,
  kind   TEXT,
  tag    TEXT,
  blurb  TEXT,
  color  TEXT,
  pos_x  REAL,
  pos_y  REAL,
  size   REAL,
  panel  TEXT,
  url    TEXT
);

CREATE TABLE IF NOT EXISTS chapters (
  id     TEXT PRIMARY KEY,
  name   TEXT,
  symbol TEXT,
  lore   TEXT,
  audio  TEXT,
  scene  TEXT,
  kind   TEXT,
  ord    INTEGER
);

CREATE TABLE IF NOT EXISTS worlds (
  id          TEXT PRIMARY KEY,
  name        TEXT,
  kind        TEXT,
  role        TEXT,
  blurb       TEXT,
  url         TEXT,
  href        TEXT,
  accent      TEXT,
  station_ids TEXT
);

CREATE TABLE IF NOT EXISTS sections (
  id          TEXT PRIMARY KEY,
  title       TEXT,
  description TEXT,
  buttons     TEXT
);

CREATE TABLE IF NOT EXISTS nav_links (
  target          TEXT PRIMARY KEY,
  label           TEXT,
  type            TEXT,
  declared_exists INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS recordings (
  id     TEXT PRIMARY KEY,
  title  TEXT,
  status TEXT,
  year   TEXT,
  role   TEXT,
  url    TEXT,
  raw    TEXT
);

CREATE TABLE IF NOT EXISTS tools (
  path      TEXT PRIMARY KEY,
  language  TEXT NOT NULL,
  lines     INTEGER NOT NULL DEFAULT 0,
  has_main  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS webgl_modules (
  path    TEXT PRIMARY KEY,
  markers TEXT,
  lines   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS constellation (
  star_id   TEXT PRIMARY KEY,
  label     TEXT NOT NULL,
  kind      TEXT NOT NULL,
  x         REAL NOT NULL,
  y         REAL NOT NULL,
  z         REAL NOT NULL,
  size      REAL NOT NULL,
  color     TEXT NOT NULL,
  ref_table TEXT NOT NULL,
  ref_id    TEXT NOT NULL,
  meta      TEXT
);

CREATE TABLE IF NOT EXISTS constellation_edges (
  src  TEXT NOT NULL,
  dst  TEXT NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY (src, dst, kind)
);

CREATE INDEX IF NOT EXISTS idx_routes_group    ON routes(grp);
CREATE INDEX IF NOT EXISTS idx_chapters_ord    ON chapters(ord);
CREATE INDEX IF NOT EXISTS idx_const_kind      ON constellation(kind);
CREATE INDEX IF NOT EXISTS idx_tools_language  ON tools(language);
