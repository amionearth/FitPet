---
name: petfit-ui-design
description: Design and implement PetFit interfaces using the approved dark, neon-lime, lavender, and soft-pink fitness-app visual direction. Use this skill whenever creating, redesigning, or polishing PetFit screens or shared UI components.
---

# PetFit UI Design Skill

## Purpose

Create a cohesive, polished, mobile-first fitness and virtual-pet app interface for **PetFit**.

The supplied three-phone fitness-app reference image is the visual north star. Reproduce its design language, not its exact screen content. PetFit must retain its own identity and features: real exercise tracking, a virtual companion, progression, challenges, GPS exploration, and pet care.

Use this skill for every new screen, component, navigation flow, and visual refinement. Do not invent a new visual style for individual pages.

## 1. Visual identity

### Overall feeling
- Premium, modern, energetic fitness application.
- Dark, immersive interface with bright, playful accents.
- Futuristic but readable; sporty without looking aggressive.
- Rounded, soft-edged, friendly components.
- Dense enough to show useful fitness information, but never visually cluttered.

### Core palette

Use these as the initial design tokens. Check the existing project theme before adding tokens; reuse or migrate existing tokens rather than creating duplicates.

| Token | Suggested value | Usage |
|---|---|---|
| `--pf-bg` | `#171719` | Main dark screen background |
| `--pf-surface` | `#222225` | Cards, sheets, navigation surfaces |
| `--pf-surface-raised` | `#2B2B30` | Raised cards and selected panels |
| `--pf-lime` | `#DDF66A` | Primary highlight, progress, key actions |
| `--pf-lime-soft` | `#E9F99B` | Soft lime surfaces and banners |
| `--pf-lavender` | `#A991F4` | Secondary accent, selected states |
| `--pf-pink` | `#E9A8E8` | Tertiary accent, rewards and friendly content |
| `--pf-text` | `#F6F5F2` | Primary text on dark surfaces |
| `--pf-muted` | `#A7A6AA` | Secondary labels and supporting text |
| `--pf-line` | `#3A393E` | Subtle borders and dividers |
| `--pf-white` | `#FFFFFF` | Bright controls and contrast surfaces |

Rules:
- Lime is the primary action/progress color.
- Lavender and pink distinguish secondary categories; do not use them randomly.
- Use dark charcoal rather than pure black for most backgrounds.
- Use white or near-white text on dark surfaces.
- Check contrast for small text and interactive states. Never sacrifice readability for color matching.
- Do not make every card brightly colored. Most surfaces should remain dark; reserve accent fills for important cards and selected states.
- Avoid gradients unless they are subtle and purposeful.

## 2. Typography

- Use a clean geometric or futuristic sans-serif for headings and prominent numbers.
- Use a highly readable sans-serif for paragraphs, labels, settings, and long-form content.
- Headings should feel compact, confident, and sporty.
- Use clear hierarchy:
  1. Screen title
  2. Main metric or card title
  3. Supporting label
  4. Helper text
- Use tabular numerals for timers, calories, distances, reps, and statistics where supported.
- Keep labels short. Prefer `328 kcal burned` over long explanatory labels inside compact cards.
- Do not use futuristic display typography for every paragraph. Readability wins.

## 3. Shape language and spacing

- Cards: generous rounded corners, generally 20–28px on mobile.
- Buttons: pill-shaped or softly rounded rectangles.
- Filters/tabs: compact pill controls with a clear selected state.
- Icon buttons: circular or rounded-square hit areas.
- Bottom navigation: floating or inset rounded capsule, visually separated from the page content.
- Progress rings: circular, thick enough to read at a glance, with a clear numeric value or icon.
- Use a consistent spacing scale (for example 4, 8, 12, 16, 20, 24, 32px).
- Keep card padding consistent. Avoid cards whose text or images touch their edges.
- Use subtle borders and restrained shadows. Avoid heavy drop shadows and excessive glassmorphism.

## 4. Layout principles

- Design mobile-first. The phone layout is the primary design target.
- Use a clear vertical hierarchy: header, key summary, primary task, secondary content, navigation.
- Use a two-column card grid only when the content remains legible at the target viewport.
- Use horizontal scrolling for compact category filters or card carousels when appropriate; make the scroll affordance understandable.
- Keep primary actions visible without requiring unnecessary scrolling.
- Respect device safe areas, especially around notches, status bars, and bottom navigation.
- Do not let the floating navigation cover buttons, workout controls, or scrollable content.
- On larger screens, expand the layout deliberately. Do not simply stretch phone cards to fill the entire desktop width.
- Keep page backgrounds and card surfaces consistent across routes.

## 5. Reference patterns to reuse

### A. Dashboard / activity screen
- Dark background.
- Short title and compact profile or utility controls in the header.
- Calendar/date strip or daily summary where relevant.
- One prominent lime challenge or daily-goal banner.
- Compact pill filters for activity categories.
- Two small summary cards for steps, goals, streaks, or similar metrics.
- A larger dark analytics card with a ring, chart, or target breakdown.
- Floating bottom navigation.

### B. Workout plan screen
- Header with avatar/profile greeting and a notification or utility action.
- A wide lime progress card with a clear workout category, duration, progress, and key metric.
- Section heading for the workout plan.
- Pill filters such as All workouts, Lower body, Upper body.
- Large rounded workout cards with an exercise image, category, duration badge, and concise exercise list.
- Strong visual separation between cards without excessive borders.

### C. Live workout screen
- Let the exercise video, camera preview, or exercise demonstration dominate the screen.
- Overlay only essential controls and live metrics.
- Use a clear pause/resume control.
- Put elapsed time, set count, rep count, and other critical values in a stable lower information panel.
- Make controls large enough to operate during exercise.
- Do not cover the user's body or important pose landmarks with decorative UI.
- Provide clear states for camera permission, tracking setup, calibration, tracking, paused, and completed.

## 6. PetFit-specific screen adaptations

The reference is a fitness UI, but PetFit is a fitness + virtual-pet experience. Adapt the style to these screens.

### Pet Home
- Make the pet the emotional focal point.
- Use a dark stage or clean visual area for the 3D pet; do not bury the pet inside a busy dashboard card.
- Show mood, hunger, energy, health, and care status as compact, readable indicators.
- Use lime for the primary care/action state, lavender for progression, and pink for affection/rewards where appropriate.
- Show the next meaningful action clearly, such as Feed, Play, Rest, or Start workout.
- Do not make the pet look like a generic fitness metric.

### Workout / ML Body Tracking
- Prioritize the live camera or video.
- Keep rep count, set count, elapsed time, form feedback, and tracking confidence readable.
- Use lime for valid rep/progress feedback; use a distinct warning treatment for poor visibility or incorrect form.
- Keep pose landmarks and skeleton overlays visually clear.
- Avoid overlays that obstruct the person being tracked.
- Provide a manual exercise selection fallback when automatic recognition is uncertain.
- Never display fabricated rep counts, calories, form scores, or tracking confidence.

### GPS Activity / Explore
- Use a dark map-friendly layout with a clear activity summary.
- Keep Start, Pause, Resume, and Finish controls obvious.
- Display distance, duration, pace/speed, and GPS accuracy as compact metric cards.
- Use lime for the active route and current activity state.
- Keep map labels and route details legible; do not allow decorative cards to hide essential map context.
- Distinguish real GPS data from simulated/demo data.

### Challenges / Duolingo-like progression
- Use stacked rounded mission cards with clear objectives and progress.
- Use lime for primary progress, lavender for levels/XP, and pink for rewards or special milestones.
- Show daily and weekly goals, streak status, completion state, and reward preview.
- Make the next action obvious.
- Celebrate completion with a short, tasteful animation; do not interrupt the user's flow.

### Pet progression / RPG
- Use compact stat cards, progress rings/bars, level labels, and evolution milestones.
- Keep the six PetFit stats visually consistent: Strength, Speed, Stamina, Defense, Agility, Health.
- Show what activity contributed to progress where possible.
- Make locked and unlocked states visually distinct.
- Do not imply that a pet stat changed unless the underlying progression system confirms it.

### Pet care, inactivity, and revival
- Use clear status labels and calm visual hierarchy.
- Warning states must be understandable, not visually confusing or manipulative.
- Present rest, protection, recovery, and revival actions clearly.
- Do not use frightening visuals, shame-based messaging, or pressure the user into unsafe exercise.
- If permanent pet death exists as an optional game mode, make the rules and recovery path explicit.

### Profile, analytics, and settings
- Keep forms simple and readable.
- Use dark surfaces, clear section headings, consistent toggles, and concise helper text.
- Use charts with the same accent palette and enough contrast.
- Avoid decorative complexity in settings and data-management screens.

## 7. Components to standardize

Build or reuse shared components rather than styling every screen independently:

- `AppScreen` / page container
- `ScreenHeader`
- `BottomNavigation`
- `ProfileAvatar`
- `MetricCard`
- `ProgressRing`
- `ProgressBar`
- `PillTab` / `FilterChip`
- `PrimaryButton` / `SecondaryButton` / `IconButton`
- `ChallengeCard`
- `WorkoutCard`
- `PetStatusCard`
- `StatCard`
- `SectionHeader`
- `EmptyState`
- `LoadingState`
- `ErrorState`
- `ConfirmationSheet` / `BottomSheet`

For each component:
- Define default, pressed, focused, disabled, loading, and selected states where relevant.
- Use the same radius, spacing, typography, and color tokens throughout.
- Ensure touch targets are comfortably large (aim for at least 44 × 44 CSS pixels).
- Keep semantic HTML and accessible labels.
- Do not create a second component that duplicates an existing component's purpose.

## 8. Motion and interaction

- Use short, smooth transitions for press, selection, progress, and navigation.
- Use subtle scale or brightness feedback for buttons.
- Animate progress rings and bars when values change, but keep animations brief.
- Use spring-like movement sparingly for pet reactions and reward moments.
- Respect `prefers-reduced-motion`.
- Avoid constant pulsing, excessive bouncing, flashing, or distracting background animation.
- Every visible control must work. Do not create decorative buttons that do nothing.
- Add loading, empty, error, success, and permission-denied states—not just the ideal state.

## 9. Icons and imagery

- Use one consistent icon family throughout the app.
- Prefer simple outline icons with consistent stroke weight.
- Use real exercise imagery or project-provided assets for workout cards where available.
- Use the actual PetFit pet model and its animations where available.
- Never use unrelated stock images as substitutes for the pet.
- Do not stretch images. Use deliberate aspect ratios and appropriate `object-fit`.
- If an asset is missing, use a clean placeholder that preserves the layout; do not invent a fake finished asset.
- Avoid emoji as the main icon system. Emoji may be used sparingly for expressive pet/reward moments.

## 10. Responsive behavior and accessibility

- Test at narrow phone widths, common Android phone sizes, and tablet/desktop widths.
- Prevent horizontal overflow except in intentional horizontal scrollers.
- Keep text readable when system font scaling is increased.
- Provide visible keyboard focus on web.
- Ensure controls can be reached by keyboard and screen readers.
- Do not communicate status through color alone; include text or icons.
- Maintain sufficient contrast for text, controls, and charts.
- Respect safe-area insets on mobile and account for the Android status/navigation bars.

## 11. Implementation rules for Codex

Before changing code:

1. Inspect the existing project structure, routes, design tokens, components, and styling approach.
2. Identify the current framework and installed dependencies.
3. Reuse existing components and state/data models wherever possible.
4. Do not replace the app architecture or install a new UI framework just to achieve this visual style.
5. Identify which existing screens are in scope and preserve their behavior.

While implementing:

1. Create or refine a single source of truth for design tokens.
2. Build shared primitives before styling many pages.
3. Apply the visual system consistently to the requested screen.
4. Preserve all existing functionality, data flow, validation, and navigation.
5. Use real project data and real state. Do not hardcode sample metrics into production screens.
6. Keep business logic out of presentational components.
7. Keep components reusable and reasonably small.
8. Avoid unnecessary dependencies and oversized abstractions.
9. Do not add unrelated features or redesign unrelated flows.
10. Do not remove existing features merely to make the screen visually simpler.

After implementation:

1. Run the project's available type checks, linting, tests, and build.
2. Test the screen at mobile and desktop widths.
3. Check safe areas, overflow, text clipping, contrast, and touch target sizes.
4. Verify every button, tab, navigation item, and interaction.
5. Confirm loading, empty, error, and permission states.
6. Report files changed, components reused/created, checks run, and any known limitations.

## 12. Visual quality checklist

Before calling a screen complete, verify:

- [ ] Dark charcoal is the dominant interface surface.
- [ ] Lime, lavender, and pink have consistent semantic roles.
- [ ] Cards and controls use the shared rounded shape language.
- [ ] Typography has a clear hierarchy and remains readable.
- [ ] Spacing is consistent.
- [ ] Primary action is visually obvious.
- [ ] Bottom navigation does not cover content.
- [ ] The screen looks like part of the same app as the other PetFit screens.
- [ ] PetFit-specific content remains prominent and understandable.
- [ ] All displayed values come from real state/data.
- [ ] All controls work and have appropriate interaction states.
- [ ] Mobile, tablet, and desktop layouts have been checked.
- [ ] Accessibility and reduced-motion behavior have been considered.

## 13. How to use this skill

When asked to create or modify a PetFit screen:

1. Read this skill.
2. Inspect the existing implementation.
3. Identify the target screen and its required functionality.
4. Apply the design tokens and matching reference pattern.
5. Reuse shared components.
6. Implement and test the actual interactions.
7. Compare the result against the supplied visual reference.
8. Summarize what changed and what remains incomplete.

**Important:** Match the reference's visual language—dark premium surfaces, bright lime/lavender/pink accents, rounded cards, compact metrics, pill filters, and floating navigation—while keeping PetFit's own product identity and functionality.
