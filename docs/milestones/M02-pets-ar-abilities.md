# M02 — Low-poly pets, AR viewer, shared abilities
**Budget:** 1.25h  |  **Tag:** `part-2-done`  |  **Showcase:** "Your pet in your room, in AR, in the browser."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M02 only. Then run the After-Session Protocol and stop.

## Goal
User picks one of 3 low-poly pets, names it, sees it in a 3D viewer with auto-rotate, can open it in AR on a supported Android phone, and sees stats plus 4 shared abilities whose power is computed from THIS user's stats.

## Prerequisites
M01 done. Models: 3 low-poly `.glb` files in `public/models/` (fox.glb, bear.glb, bird.glb or whatever you downloaded) with a license note in `public/models/LICENSES.md`.
Human: download from free CC0 packs (for example Kenney or Quaternius; confirm the license on each pack page says CC0).
If no models are available: implement `scripts/make-placeholder-models.mjs` using `@gltf-transform/core` to generate three simple low-poly animal-ish `.glb` files (boxes and spheres, different colors) so work is not blocked. Mark them as placeholders in PROGRESS.md.

## SQL (`supabase/migrations/002_pets.sql`)
```sql
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  species text not null check (species in ('fox','bear','bird')),
  stage text not null default 'egg',
  total_xp numeric not null default 0,
  stats jsonb not null default '{}',
  hunger numeric not null default 100,
  alive boolean not null default true,
  last_active_at timestamptz default now(),
  critical_until timestamptz,
  died_at timestamptz,
  created_at timestamptz default now()
);
alter table public.pets enable row level security;
create policy "pets own all" on public.pets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

## Build tasks
1. `src/config/pets.ts`: species, display names, model path, starting stat leans (REFERENCE.md section 7), tint colors.
2. `src/lib/abilities.ts`: the 4 shared abilities and `computeAbilities(stats, stage)` returning concrete numbers (REFERENCE.md section 7). Pure functions plus unit tests.
3. `src/lib/pet.ts` (start): `createPet(species, name)`, `stageFromXp(totalXp)`, stage multipliers and scales from REFERENCE.md section 6. Pure and tested. (Growth logic arrives in M04.)
4. DataStore: add `getPet`, `savePet`; implement in both stores.
5. `PetView` component wrapping `<model-viewer>` (`@google/model-viewer`):
   - props: species, stage, tint, glow; attributes: `camera-controls auto-rotate shadow-intensity ar ar-modes="webxr scene-viewer quick-look"`.
   - Add TypeScript JSX typings for the custom element.
   - Apply scale by stage and tint via the model-viewer material API after the `load` event.
   - A visible "View in AR" button; if AR is unsupported show "AR needs a supported Android phone with Chrome" and keep the 3D view.
   - Egg stage: show a simple egg (scaled sphere placeholder or tinted model scaled tiny) with a "hatches after your first workout" caption.
6. Character select screen (first-time after onboarding): 3 cards (model preview, lean text such as "fast and agile"), name input, confirm to create the pet.
7. Home screen: PetView, stats bars (6 stats), stage label, an "Abilities" panel listing the 4 shared abilities with computed power for this user, and a note "Same abilities for every pet. Your training decides the power."
8. "Visit Shop in AR" button: stub that opens a tiny shop-stand model in model-viewer AR if `public/models/shop.glb` exists; otherwise hide it.
9. A debug panel (`?debug=1`) with buttons to set stage and add XP to preview growth and evolution visuals.

## Acceptance tests
- Create a pet, refresh, the pet persists (supabase when signed in, local when guest).
- Two pets with different stats show different ability numbers (unit test).
- Stage change in the debug panel visibly changes scale/tint.
- On a supported Android phone, "View in AR" places the pet on the floor (NOT TESTABLE HERE; human must test).

## Human steps
Test AR on the deployed URL with your demo phone. Record M02.mp4 including the AR placement.

## Cut list
Drop the shop AR stub, drop glow, keep 3D + AR for the pet only.

## Fail-safe
If AR is not supported on your demo phone, show the 3D viewer and play the AR recording from another device.
