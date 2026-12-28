-- Repeatable seed data. Pokémon metadata comes from PokéAPI.
INSERT INTO teams (id, trainer_email, name, format, generation, description, is_public, created_at, updated_at) VALUES
('11111111-1111-4111-8111-111111111101', 'trainer@example.com', 'Kanto Classics', 'singles', 1, 'Original Red/Blue core built by Yelnur Pashanov (ID 250574) featuring Tauros, Snorlax, and Chansey.', true, '2026-11-10T00:00:00Z', '2026-11-10T10:00:00.000Z'),
('11111111-1111-4111-8111-111111111102', 'trainer@example.com', 'Pelipper Rain VGC', 'vgc', 9, 'Regulation H rain balance with Pelipper, Archaludon, Basculegion, and Amoonguss.', true, '2026-12-01T00:00:00Z', '2026-12-01T12:30:00.000Z'),
('11111111-1111-4111-8111-111111111103', 'trainer@example.com', 'Trick Room Hyper Offense', 'doubles', 9, 'Indeedee-F and Armarouge Expanding Force core with Torkoal and Ursaluna Bloodmoon.', true, '2026-12-04T00:00:00Z', '2026-12-04T09:15:00.000Z'),
('11111111-1111-4111-8111-111111111104', 'trainer@example.com', 'Bronzor Little Cup Stall', 'little_cup', 4, 'Private Level 5 LC test squad built around Bronzor, Mienfoo, and Vullaby.', false, '2026-11-22T00:00:00Z', '2026-11-22T15:40:00.000Z'),
('11111111-1111-4111-8111-111111111105', 'trainer@example.com', 'Hoenn Weather Clash', 'doubles', 3, 'Gen 3 double battle sandbox with Tyranitar sand and Swampert support.', true, '2026-11-18T00:00:00Z', '2026-11-18T11:20:00.000Z'),
('11111111-1111-4111-8111-111111111106', 'trainer@example.com', 'Unova VoltTurn Balance', 'singles', 5, 'Rotom-Wash and Scizor pivot core paired with Latios and Ferrothorn.', true, '2026-11-28T00:00:00Z', '2026-11-28T14:05:00.000Z'),
('11111111-1111-4111-8111-111111111107', 'trainer@example.com', 'Alola Sun Sweepers', 'vgc', 7, 'Charizard-Y and Chlorophyll Venusaur core with Incineroar Intimidate cycling.', false, '2026-12-08T00:00:00Z', '2026-12-08T18:00:00.000Z'),
('11111111-1111-4111-8111-111111111108', 'trainer@example.com', 'Custom Draft Cup', 'custom', 8, 'Friendly draft league roster testing Dragapult, Rillaboom, and Corviknight.', true, '2026-12-14T00:00:00Z', '2026-12-14T20:10:00.000Z'),
('b1ac02f5-d6f8-492d-a9ce-8bef8a9caff6', 'trainer@example.com', 'Sinnoh Rain Control', 'custom', 4, 'Rain-focused control roster.', true, '2026-12-19T00:00:00Z', '2026-12-19T12:00:00Z'),
('7ecf4672-8170-4d54-b277-c4cd99ba7a9f', 'trainer@example.com', 'Paldea Sun Balance', 'singles', 9, 'Sun-based balanced roster.', true, '2026-12-19T00:00:00Z', '2026-12-19T12:00:00Z')
ON CONFLICT DO NOTHING;
INSERT INTO pokemon (pokedex_id, name, types, base_stats, sprite_url) VALUES
(128, 'tauros', ARRAY['normal'], '{"special-attack":40,"hp":75,"speed":110,"defense":95,"attack":100,"special-defense":70}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/128.png'),
(143, 'snorlax', ARRAY['normal'], '{"speed":30,"hp":160,"attack":110,"special-defense":110,"defense":65,"special-attack":65}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/143.png'),
(113, 'chansey', ARRAY['normal'], '{"special-attack":35,"hp":250,"speed":50,"defense":5,"attack":5,"special-defense":105}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/113.png'),
(279, 'pelipper', ARRAY['water', 'flying'], '{"speed":65,"hp":60,"attack":50,"special-defense":70,"defense":100,"special-attack":95}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/279.png'),
(1018, 'archaludon', ARRAY['steel', 'dragon'], '{"special-attack":125,"hp":90,"speed":85,"defense":130,"attack":105,"special-defense":65}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1018.png'),
(902, 'basculegion-male', ARRAY['water', 'ghost'], '{"special-attack":80,"hp":120,"speed":78,"defense":65,"attack":112,"special-defense":75}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/902.png'),
(591, 'amoonguss', ARRAY['grass', 'poison'], '{"speed":30,"hp":114,"attack":85,"special-defense":80,"defense":70,"special-attack":85}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/591.png'),
(10186, 'indeedee-female', ARRAY['psychic', 'normal'], '{"special-attack":95,"hp":70,"speed":85,"defense":65,"attack":55,"special-defense":105}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10186.png'),
(936, 'armarouge', ARRAY['fire', 'psychic'], '{"special-attack":125,"hp":85,"speed":75,"defense":100,"attack":60,"special-defense":80}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/936.png'),
(324, 'torkoal', ARRAY['fire'], '{"special-attack":85,"hp":70,"speed":20,"defense":140,"attack":85,"special-defense":70}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/324.png'),
(10272, 'ursaluna-bloodmoon', ARRAY['ground', 'normal'], '{"speed":52,"defense":120,"attack":70,"hp":113,"special-defense":65,"special-attack":135}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10272.png'),
(436, 'bronzor', ARRAY['steel', 'psychic'], '{"special-attack":24,"hp":57,"speed":23,"defense":86,"attack":24,"special-defense":86}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/436.png'),
(619, 'mienfoo', ARRAY['fighting'], '{"special-attack":55,"hp":45,"speed":65,"defense":50,"attack":85,"special-defense":50}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/619.png'),
(629, 'vullaby', ARRAY['dark', 'flying'], '{"special-attack":45,"hp":70,"speed":60,"defense":75,"attack":55,"special-defense":65}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/629.png'),
(248, 'tyranitar', ARRAY['rock', 'dark'], '{"special-attack":95,"hp":100,"speed":61,"defense":110,"attack":134,"special-defense":100}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/248.png'),
(260, 'swampert', ARRAY['water', 'ground'], '{"special-attack":85,"hp":100,"speed":60,"defense":90,"attack":110,"special-defense":90}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/260.png'),
(10009, 'rotom-wash', ARRAY['electric', 'water'], '{"speed":86,"hp":50,"attack":65,"special-defense":107,"defense":107,"special-attack":105}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10009.png'),
(212, 'scizor', ARRAY['bug', 'steel'], '{"special-attack":55,"hp":70,"speed":65,"defense":100,"attack":130,"special-defense":80}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/212.png'),
(381, 'latios', ARRAY['dragon', 'psychic'], '{"special-attack":130,"hp":80,"speed":110,"defense":80,"attack":90,"special-defense":110}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/381.png'),
(598, 'ferrothorn', ARRAY['grass', 'steel'], '{"special-attack":54,"hp":74,"speed":20,"defense":131,"attack":94,"special-defense":116}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/598.png'),
(10035, 'charizard-mega-y', ARRAY['fire', 'flying'], '{"speed":100,"defense":78,"attack":104,"hp":78,"special-defense":115,"special-attack":159}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10035.png'),
(3, 'venusaur', ARRAY['grass', 'poison'], '{"speed":80,"hp":80,"attack":82,"special-defense":100,"defense":83,"special-attack":100}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/3.png'),
(727, 'incineroar', ARRAY['fire', 'dark'], '{"special-attack":80,"hp":95,"speed":60,"defense":90,"attack":115,"special-defense":90}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/727.png'),
(887, 'dragapult', ARRAY['dragon', 'ghost'], '{"special-attack":100,"hp":88,"speed":142,"defense":75,"attack":120,"special-defense":75}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/887.png'),
(812, 'rillaboom', ARRAY['grass'], '{"special-attack":60,"hp":100,"speed":85,"defense":90,"attack":125,"special-defense":70}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/812.png'),
(823, 'corviknight', ARRAY['flying', 'steel'], '{"special-attack":53,"hp":98,"speed":67,"defense":105,"attack":87,"special-defense":85}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/823.png'),
(445, 'garchomp', ARRAY['dragon', 'ground'], '{"speed":102,"hp":108,"attack":130,"special-defense":85,"defense":95,"special-attack":80}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/445.png'),
(448, 'lucario', ARRAY['fighting', 'steel'], '{"speed":90,"hp":70,"attack":110,"special-defense":70,"defense":70,"special-attack":115}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/448.png'),
(25, 'pikachu', ARRAY['electric'], '{"speed":90,"hp":35,"attack":55,"special-defense":50,"defense":40,"special-attack":50}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png'),
(9, 'blastoise', ARRAY['water'], '{"speed":78,"hp":79,"attack":83,"special-defense":105,"defense":100,"special-attack":85}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/9.png'),
(94, 'gengar', ARRAY['ghost', 'poison'], '{"speed":110,"hp":60,"attack":65,"special-defense":75,"defense":60,"special-attack":130}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/94.png'),
(149, 'dragonite', ARRAY['dragon', 'flying'], '{"speed":80,"hp":91,"attack":134,"special-defense":100,"defense":95,"special-attack":100}'::jsonb, 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/149.png')
ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111101'::uuid, id, 1 FROM pokemon WHERE name = 'tauros' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111101'::uuid, id, 2 FROM pokemon WHERE name = 'snorlax' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111101'::uuid, id, 3 FROM pokemon WHERE name = 'chansey' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111102'::uuid, id, 1 FROM pokemon WHERE name = 'pelipper' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111102'::uuid, id, 2 FROM pokemon WHERE name = 'archaludon' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111102'::uuid, id, 3 FROM pokemon WHERE name = 'basculegion-male' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111102'::uuid, id, 4 FROM pokemon WHERE name = 'amoonguss' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111103'::uuid, id, 1 FROM pokemon WHERE name = 'indeedee-female' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111103'::uuid, id, 2 FROM pokemon WHERE name = 'armarouge' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111103'::uuid, id, 3 FROM pokemon WHERE name = 'torkoal' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111103'::uuid, id, 4 FROM pokemon WHERE name = 'ursaluna-bloodmoon' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111104'::uuid, id, 1 FROM pokemon WHERE name = 'bronzor' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111104'::uuid, id, 2 FROM pokemon WHERE name = 'mienfoo' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111104'::uuid, id, 3 FROM pokemon WHERE name = 'vullaby' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111105'::uuid, id, 1 FROM pokemon WHERE name = 'tyranitar' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111105'::uuid, id, 2 FROM pokemon WHERE name = 'swampert' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111106'::uuid, id, 1 FROM pokemon WHERE name = 'rotom-wash' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111106'::uuid, id, 2 FROM pokemon WHERE name = 'scizor' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111106'::uuid, id, 3 FROM pokemon WHERE name = 'latios' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111106'::uuid, id, 4 FROM pokemon WHERE name = 'ferrothorn' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111107'::uuid, id, 1 FROM pokemon WHERE name = 'charizard-mega-y' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111107'::uuid, id, 2 FROM pokemon WHERE name = 'venusaur' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111107'::uuid, id, 3 FROM pokemon WHERE name = 'incineroar' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111108'::uuid, id, 1 FROM pokemon WHERE name = 'dragapult' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111108'::uuid, id, 2 FROM pokemon WHERE name = 'rillaboom' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '11111111-1111-4111-8111-111111111108'::uuid, id, 3 FROM pokemon WHERE name = 'corviknight' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT 'b1ac02f5-d6f8-492d-a9ce-8bef8a9caff6'::uuid, id, 1 FROM pokemon WHERE name = 'garchomp' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT 'b1ac02f5-d6f8-492d-a9ce-8bef8a9caff6'::uuid, id, 2 FROM pokemon WHERE name = 'lucario' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '7ecf4672-8170-4d54-b277-c4cd99ba7a9f'::uuid, id, 1 FROM pokemon WHERE name = 'pikachu' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '7ecf4672-8170-4d54-b277-c4cd99ba7a9f'::uuid, id, 2 FROM pokemon WHERE name = 'blastoise' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '7ecf4672-8170-4d54-b277-c4cd99ba7a9f'::uuid, id, 3 FROM pokemon WHERE name = 'gengar' ON CONFLICT DO NOTHING;
INSERT INTO team_pokemon (team_id, pokemon_id, slot) SELECT '7ecf4672-8170-4d54-b277-c4cd99ba7a9f'::uuid, id, 4 FROM pokemon WHERE name = 'dragonite' ON CONFLICT DO NOTHING;
