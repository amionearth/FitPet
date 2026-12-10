# M07 — Shop + coins (cosmetic only)
**Budget:** 0.5h  |  **Tag:** `part-7-done`  |  **Showcase:** "Spend what you earn. Cosmetic only, no pay-to-win."

## Paste this (or just say "Run the builder.")
> Read AGENTS.md, docs/BUILDER.md, docs/REFERENCE.md, docs/PROGRESS.md and this file. Execute M07 only. Then run the After-Session Protocol and stop.

## Goal
Coins earned from workouts and battles buy cosmetic items that visibly change the pet and its scene. No item affects stats.

## Prerequisites
M04 (coins exist), M02 (PetView).

## SQL (`supabase/migrations/005_inventory.sql`)
```sql
create table public.inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  equipped boolean not null default false,
  acquired_at timestamptz default now(),
  primary key (user_id, item_id)
);
alter table public.inventory enable row level security;
create policy "inventory own all" on public.inventory for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

## Build tasks
1. `src/config/shop.ts`: 8 items with id, name, type (`color` | `background` | `trail` | `accessory`), price, preview: e.g. 3 color tints (50-120 coins), 2 backgrounds (CSS gradients or a skybox image if you have one) (80-150), 1 particle trail (CSS particles over the viewer) (150), 2 accessories (an extra small `.glb` attached if available, else a 2D badge overlay) (100-200). Prices tuned so a few workouts earn the first item.
2. DataStore: `listInventory`, `buyItem(itemId)` (atomic: check coins, deduct, insert), `equipItem(itemId)` (one equipped per type). Reject buying with insufficient coins; never allow negative coins.
3. `ShopScreen`: grid of items with price, owned/equipped state, live preview on the pet (try-on before buying), coin balance header, buy and equip buttons.
4. `PetView` reads equipped items: tint, background, trail overlay, accessory.
5. "Visit Shop in AR" button (from M02): show only if `public/models/shop.glb` exists.
6. Coin earning is already in M04/M06; add a visible coin toast.

## Acceptance tests
- Cannot buy without enough coins; coins never go negative; purchases persist after refresh.
- Equipping an item changes the pet view; only one item per type is equipped.
- Unit test for purchase logic.

## Human steps
Earn coins in a workout (or demo boost), buy an item, record M07.mp4.

## Cut list
Drop trail and accessory types; keep colors and backgrounds.

## Fail-safe
Local inventory works in guest mode with no backend.
