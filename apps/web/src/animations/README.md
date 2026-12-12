# Fsociety interaction layer

A single, reusable motion system built on the libraries the app already ships
(`motion` / Framer Motion, GSAP, `lucide-react`). No new animation dependencies
were added.

## Conventions

- **Timing and easing** live in `src/animations/presets.ts`. Prefer these over
  ad-hoc values.
- **Reduced motion**: every JS animation checks `useReducedMotion()`; global CSS
  keeps `prefers-reduced-motion: reduce` at near-zero durations.
- **Touch vs. mouse**: desktop-only effects (magnetic pull, spotlight) use
  `useCoarsePointer()` internally and stay disabled on touch hardware.
- **Interruptibility**: state changes animate with springs or CSS transitions,
  never with queued timelines, so input can reverse mid-flight.
- **Performance**: animate `transform` / `opacity`, batch pointer work into
  `requestAnimationFrame`, and clean up listeners on unmount.

## Where things live

```
src/animations/
  presets.ts                     durations, easings, shared transitions
  transitions/navigationStack.ts direction classification for history entries
  transitions/useDirectionalNavigation.ts
  transitions/PageTransition.tsx
  transitions/ScrollRestoration.tsx

src/hooks/
  useReducedMotion.ts            single source of truth for reduced motion
  useCoarsePointer.ts            touch-first detection
  useThemeReveal.ts              origin-based circular theme reveal
  useAnimatedCounter.ts          interruptible number tween
  useMagneticButton.ts           constrained desktop magnetic pull
  useMouseSpotlight.ts           pointer spotlight CSS variables
  useElasticOverscroll.ts        touch edge resistance
  useSwipeActions.ts             horizontal swipe-to-reveal gesture
  useHoldToConfirm.ts            press-and-hold progress
  useSelectionToolbar.ts         text selection tracking

src/components/interactions/
  AnimatedTabs.tsx               shared layoutId tab indicator
  ElasticScrollArea.tsx          wrapper for useElasticOverscroll
  SwipeActionRow.tsx             touch swipe row with keyboard fallback
  HoldToConfirmButton.tsx        progress button (keyboard equivalent included)
  FloatingSelectionToolbar.tsx   copy/highlight toolbar for selected text
  Magnetic.tsx                   magnetic CTA wrapper
  MouseSpotlight.tsx             spotlight overlay for a spotlit element
  SortableList.tsx               drag-and-drop reorder list + keyboard controls
  MultiFileDropzone.tsx          stacked multi-file picker

src/components/feedback/
  Skeleton.tsx                   skeleton primitives (cards, grid, detail, rows)
  AnimatedNumber.tsx             animated counter with an SR-readable value
  ProgressSteps.tsx              continuous step indicator
  ValidationChecklist.tsx        real-time rule checklist
  UndoToast.tsx                  timed undo affordance
  ParticleBurst.tsx              provider + hook for completion particles

src/components/shared/
  MorphIcons.tsx                 plus/minus, heart, menu/close
  ExpandingButton.tsx            icon button that reveals its label
  ExpandingCard.tsx              height-auto expand/collapse card
```

## Integration status

| Feature | Status | Where |
| --- | --- | --- |
| Theme switching with origin reveal | Integrated | `NavBar` → `ThemeToggle`, `ThemeProvider`, `index.html` pre-paint script |
| Continuous progress | Integrated | `SignUpPage`, `ShippingProfilePage` |
| Skeleton transitions | Integrated | `ShopPage`, `ProductPage`, `SearchModal`, `HomePage` |
| Input feedback | Integrated | `SignUpPage` password checklist |
| Elastic overscroll | Integrated | `FilterRail` category strip |
| Swipe actions | Integrated | `WishlistPage` rows |
| Hold to confirm | Reusable | `HoldToConfirmButton` |
| Floating selection toolbar | Integrated | `ConceptDetailPage` |
| Particle feedback | Integrated | `ProductCard` wishlist, `ProductPage` add-to-bag/wishlist |
| Multi-selection stacking | Reusable | `MultiFileDropzone` |
| Natural empty states | Integrated | `WishlistPage`, `CartDrawer`, `ProductGrid` |
| Button press feedback | Integrated | global CSS + `Button` |
| Animated tab indicators | Integrated | `FilterRail` |
| Animated number counters | Integrated | `ShopPage`, `CartDrawer`, `CheckoutPage` |
| Expanding cards | Reusable | `ExpandingCard` |
| Magnetic buttons | Integrated | `HomePage` CTA, `ProductPage` add-to-bag |
| Mouse spotlight | Integrated | `ProductCard` |
| Icon morphing | Integrated | hearts, quantity controls, `NavBar` menu, theme toggle |
| Expanding buttons | Integrated | `ProductCard` wishlist control |
| Direction-aware page transitions | Integrated | `Shell` → `PageTransition` |
| Animated sorting | Integrated | `ProductGrid` layout animations |
| Drag and drop | Reusable | `SortableList` |
| Interruptible animations | Integrated | springs/RAF throughout |
| Animated undo | Integrated | `WishlistPage` + `wishlistStore.restore` |

## Using the reusable modules

### Hold to confirm

```tsx
<HoldToConfirmButton
  icon={<Trash2 size={15} />}
  duration={1200}
  onConfirm={() => deleteAccount()}
>
  Delete account
</HoldToConfirmButton>
```

Pointer/touch users must hold; keyboard and screen-reader activation fire on a
normal click (`event.detail === 0`), so the action is never gesture-only.

### Sortable list

```tsx
<SortableList
  items={savedAddresses}
  onReorder={setSavedAddresses}
  itemLabel={(address) => address.label}
  renderItem={(address) => <AddressSummary address={address} />}
/>
```

Drag is handled by the grip; arrow buttons and Arrow Up/Down on the grip provide
the keyboard alternative. Item identity (`id`) is preserved.

### Multi-file stack

```tsx
<MultiFileDropzone
  accept="image/*"
  maxFiles={6}
  onFilesSelected={(files) => setFiles(files)}
/>
```

The component keeps the real `File` objects and preview object URLs (revoked on
removal/unmount). Wire `onFilesSelected` to the real upload when an endpoint
exists; it does not fake an upload on its own.

### Expanding card

```tsx
<ExpandingCard title="Care instructions" subtitle="Wash and storage">
  <p>…</p>
</ExpandingCard>
```

Collapsed content is unmounted, so expensive children are not rendered until
the card opens.

## Notes and limits

- The undo toast is only used where undo is truthful. The wishlist is local and
  persisted, so restoration is real; cart/checkout mutations are not presented
  as undoable.
- The light theme is an opt-in inversion of the existing tokens. A handful of
  hard-coded translucent utilities are mapped in `tokens.css`; new components
  should keep using the CSS variables.
- Direction detection keeps a small session-scoped navigation stack in
  `sessionStorage`. A POP that cannot be matched (for example after a reload)
  falls back to no directional offset instead of guessing.
- The view transition reveal falls back to a same-colour iris overlay when the
  View Transitions API is unavailable or the document is hidden.
- Fixed overlays rendered inside a page move with the page transition, because
  the animating wrapper becomes their containing block. Wrap them in
  `PageOverlay` (`src/components/shared/PageOverlay.tsx`), which portals into
  `#page-overlay-root` inside the app shell so `position: fixed` is relative to
  the viewport while keeping the app's stacking order.
