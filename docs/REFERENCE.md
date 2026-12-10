# REFERENCE.md — shared facts (exercises, formulas, constants)

Treat every number here as a STARTING VALUE stored in config files so it can be tuned in minutes.

## 1. The 15 exercises
Columns: id | name | tracking | unit | hardness | stats fed (weight) | camera view | weighted
| id | name | tracking | unit | hardness | stats fed | view | weighted |
|----|------|----------|------|----------|-----------|------|----------|
| pushup | Push-ups | camera | reps | 1.5 | strength 1.0 | side | no |
| squat | Squats | camera | reps | 1.2 | strength 0.6, stamina 0.4 | side | no |
| burpee | Burpees | camera (beta) | reps | 2.5 | stamina 0.5, strength 0.5 | side | no |
| pullup | Pull-ups | camera (beta) | reps | 3.0 | strength 1.0 | front | no |
| plank | Plank | camera | seconds | 1.3 | defense 1.0 | side | no |
| lunge | Lunges | camera | reps | 1.3 | agility 0.5, strength 0.5 | side | no |
| curl | Dumbbell bicep curl | camera | reps | 1.4 | strength 1.0 | front | yes |
| shoulder_press | Dumbbell shoulder press | camera | reps | 1.8 | strength 0.6, defense 0.4 | front | yes |
| lateral_raise | Lateral raise | camera (beta) | reps | 1.3 | agility 0.5, defense 0.5 | front | yes |
| triceps_ext | Overhead triceps extension | camera (beta) | reps | 1.4 | strength 1.0 | side | yes |
| rdl | Romanian deadlift | camera (beta) | reps | 2.5 | strength 0.6, defense 0.4 | side | yes |
| bench | Bench press | manual | reps | 2.2 | strength 1.0 | - | yes |
| run | Running | gps | km | 2.0 | speed 0.6, stamina 0.4 | - | no |
| cycle | Cycling | gps | km | 1.2 | stamina 1.0 | - | no |
| walk | Walking | gps | km | 0.5 | health 1.0 | - | no |

Pet stats (0-100 each): strength, speed, stamina, defense, agility, health.
"beta" exercises appear in the picker with a BETA tag; they must not crash if the counter is rough.

## 2. Camera placement guide (shown on the setup card)
| id | Phone orientation | Distance | Camera height | View | Tip text |
|----|-------------------|----------|---------------|------|----------|
| squat | portrait | 2-2.5 m | hip height | side or 45 deg | "Stand sideways. Whole body from head to feet must be visible." |
| pushup | landscape | 1.5-2 m | on the floor, low | side | "Lie side-on to the phone. Prop it against a wall or bottle." |
| curl | portrait | 1.5-2 m | chest height | front | "Face the phone. Both arms and shoulders in frame." |
| shoulder_press | portrait | 2 m | chest height | front | "Face the phone. Keep wrists and elbows in frame at the top." |
| lunge | portrait | 2.5 m | hip height | side | "Stand sideways with room to step forward." |
| plank | landscape | 2 m | on the floor, low | side | "Hold side-on. Head to heels in frame." |
| pullup | portrait | 2.5 m | waist height | front | "Face the phone. Hands on the bar, full body visible." |
| lateral_raise | portrait | 2 m | chest height | front | "Face the phone with arms visible out to the sides." |
| triceps_ext | portrait | 2 m | chest height | side | "Stand sideways. Elbow and wrist stay in frame overhead." |
| rdl | portrait | 2.5 m | hip height | side | "Stand sideways. Shoulder, hip, knee in frame." |
| burpee | portrait | 2.5-3 m | waist height | side | "Leave room to drop to the floor and jump." |

## 3. MediaPipe landmark indices (33-point model)
0 nose | 11 L shoulder | 12 R shoulder | 13 L elbow | 14 R elbow | 15 L wrist | 16 R wrist |
23 L hip | 24 R hip | 25 L knee | 26 R knee | 27 L ankle | 28 R ankle | 29/30 heels | 31/32 foot index.
Landmarks give x,y (normalized 0-1), z, and `visibility` (0-1). Use the side with higher average visibility.

## 4. Rep rules (angles in degrees, computed in 2D with aspect-ratio correction; smooth with EMA alpha about 0.4)
| id | Joint triple (A-B-C) | Start position | Extended angle | Flexed angle | Extra form checks |
|----|----------------------|----------------|----------------|--------------|-------------------|
| squat | hip-knee-ankle | extended | > 160 | < 100 | knee angle depth; torso not collapsing |
| pushup | shoulder-elbow-wrist | extended | > 155 | < 90 | shoulder-hip-ankle > 150 (no sagging hips) |
| curl | shoulder-elbow-wrist | extended | > 150 | < 50 | upper arm stays near vertical |
| shoulder_press | shoulder-elbow-wrist | flexed | > 160 (top) | < 90 (bottom) | wrists above shoulders at top |
| lunge | hip-knee-ankle (front knee = smaller angle) | extended | > 160 | < 100 | torso upright |
| lateral_raise | hip-shoulder-elbow | rest (< 30) | > 75 (top) | < 30 | arms roughly symmetric |
| triceps_ext | shoulder-elbow-wrist | extended | > 155 | < 70 | elbow stays up |
| rdl | shoulder-hip-knee | extended | > 160 | < 115 | back straight |
| pullup | shoulder-elbow-wrist | extended | > 155 | < 70 | full hang at the bottom (beta) |
| burpee | torso orientation | standing | upright | horizontal (> 60 deg from vertical) | composite cycle (beta) |
| plank | shoulder-hip-ankle | hold | > 160 and near horizontal | - | timer counts seconds while held |

Rep = full cycle start -> opposite threshold reached -> back to start, with duration >= 600 ms. Use hysteresis (small
dead band) so jitter does not double count. Reject reps faster than a plausible minimum.
Form score (0.5-1.0) = average of depth score (how fully the range was reached) and alignment score (extra checks).

## 5. Formulas (src/lib/xp.ts)
```
work:  reps -> reps | plank -> seconds / 3 | gps -> km * 20
intensity   = clamp(1 + (work_this_session / user_avg_work_for_exercise_last_7_days - 1) * 0.5, 0.6, 1.5)   (1.0 if no history)
form_score  = 0.5..1.0 (1.0 for gps/manual)
load_factor = weighted ? 1 + weight_kg / user_bodyweight_kg : 1
session_xp  = work * hardness * intensity * form_score * load_factor
duration_bonus = min(minutes / 60 * 0.2, 0.3)
streak_bonus   = min(streak_days * 0.05, 0.5)
growth_xp      = session_xp * (1 + duration_bonus + streak_bonus)
daily cap: first 1000 growth_xp per day at 100%, the rest at 50%
stat gain per stat = growth_xp * 0.1 * stat_weight   (stat max 100)
```
Sanity caps: session_xp <= 2000. Bench/weighted jump > 50% over last logged weight: xp x0.5 and a warning.

## 6. Pet stages and life
Stages by total growth_xp: Egg 0 (hatches at first workout) | Baby 1 | Teen 500 | Adult 2000 | Legend 8000.
Stage multiplier for ability power: Egg 0.5, Baby 0.7, Teen 0.85, Adult 1.0, Legend 1.2.
Visuals: same 3D model, scale (Egg 0.5, Baby 0.6, Teen 0.8, Adult 1.0, Legend 1.2), tint by top stat, glow for Legend.
Hunger 0-100: decays 4 per hour; feeding adds growth_xp * 0.5 (cap 100). Mood = f(hunger, streak).
Inactivity: 1-2 days hungry/sad; 3-4 days weak (-20% stats while weak); 5 days CRITICAL with a 48 h countdown; then dead.
Rest Day token: 2 per month, pauses the countdown/streak loss for 24 h. Streak freeze: 1 free per week.
Daily streak counts when the user earns >= 100 growth_xp that day.
Demo mode multiplier: DEMO_XP_MULTIPLIER = 10 so growth is visible in minutes.

## 7. Pets and shared abilities
Three species (keys: fox, bear, bird; display names/skins can change to match the downloaded models):
| species | starting stats (base 10 + lean) |
|---------|---------------------------------|
| fox  | speed +15, agility +10 |
| bear | strength +10, defense +15 |
| bird | agility +15, stamina +10 |
ALL pets share the same 4 abilities. Power depends on THIS user's stats, so every user's pet differs:
| ability | stat used | base | effect |
|---------|-----------|------|--------|
| Power Strike | strength | 20 | damage |
| Swift Dash | speed | 14 | damage + go first next turn (cooldown 3) |
| Iron Guard | defense | 0 | shield absorbing damage = 0.8 * defense * stage_mult (cooldown 3) |
| Second Wind | stamina | 0 | heal = 0.4 * (stamina + health) * stage_mult / 2 (cooldown 4) |
Damage abilities: `power = base * (1 + stat / 100) * stage_multiplier`. Show the numbers on the pet screen.

## 8. Battles (src/lib/battle.ts)
HP = 100 + health * 2 + stamina * 1.5; ATK = strength; DEF = defense; SPD = speed; EVA = min(agility / 200, 0.25).
Higher SPD acts first. Basic attack = max(1, ATK * 0.5 - DEF * 0.25) * random(0.85..1.15).
Ability use: pick an available ability by simple heuristic (heal when HP < 35%, shield if hit hard, else strongest damage).
Seeded RNG (mulberry32) so replays are deterministic. Max 30 turns, higher remaining HP% wins.
Rating: ELO-style, K = 32. Coins: win 30 + 5 * (opponent_stage_index), loss 8.

## 9. Coins
Earn: 1 coin per 10 growth_xp, daily challenge 25, battle win (above). Spend in the shop (cosmetic only).

## 10. Revival challenges (scaled by level: beginner / intermediate / advanced)
Run 5 km (2 / 3.5 / 5) | push-ups in one day (30 / 60 / 100, may be split) | squats (80 / 150 / 200) |
plank total (2 / 3.5 / 5 min) | mixed: 50 squats + 30 push-ups + 1 km run (scaled).
On completion: a new Egg + legacy bonus (+5% XP per stage the old pet reached, max +20%); the memorial persists.

## 11. Safety copy (must appear)
"Stop if you feel pain or dizziness. Not medical advice." Revival challenges are scaled to level and the user may split them
across the day. Rest Day tokens exist so illness/injury never forces exercise.
