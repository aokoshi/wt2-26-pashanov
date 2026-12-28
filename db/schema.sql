CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_email text NOT NULL DEFAULT 'trainer@example.com',
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60),
  format text NOT NULL CHECK (format IN ('singles', 'doubles', 'vgc', 'little_cup', 'custom')),
  generation integer NOT NULL CHECK (generation BETWEEN 1 AND 9),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS teams_name_unique ON teams (lower(name));
CREATE INDEX IF NOT EXISTS teams_format_idx ON teams (format);

CREATE TABLE IF NOT EXISTS pokemon (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pokedex_id integer NOT NULL UNIQUE CHECK (pokedex_id > 0),
  name text NOT NULL UNIQUE,
  types text[] NOT NULL CHECK (cardinality(types) BETWEEN 1 AND 2),
  base_stats jsonb NOT NULL CHECK (jsonb_typeof(base_stats) = 'object'),
  sprite_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS team_pokemon (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  pokemon_id uuid NOT NULL REFERENCES pokemon(id) ON DELETE RESTRICT,
  slot integer NOT NULL CHECK (slot BETWEEN 1 AND 6),
  nickname text CHECK (char_length(nickname) <= 60),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, slot),
  UNIQUE (team_id, pokemon_id)
);
CREATE INDEX IF NOT EXISTS team_pokemon_team_idx ON team_pokemon (team_id);
CREATE INDEX IF NOT EXISTS team_pokemon_pokemon_idx ON team_pokemon (pokemon_id);
