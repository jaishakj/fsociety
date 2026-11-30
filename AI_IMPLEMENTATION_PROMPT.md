# INSTRUCTION: COMPLETE PRODUCTION TRANSFORMATION OF FSOCIETY E-COMMERCE

You are an expert full-stack engineer and cybersecurity specialist. Your mission is to take the existing `fsociety` repository (FastAPI backend + Vite/React frontend + PostgreSQL/Alembic) and execute a complete production transformation across five critical pillars:
1. **Security Hardening & Access Control**
2. **Core E-Commerce Architecture (Variants, OMS, Payments, Inventory Locks)**
3. **Frontend Shopping Flow & Checkout Overhaul**
4. **Tasteful Cyberpunk Animation & Micro-Interactions (Anti-Cringe)**
5. **Brand Coherence & Scarcity Drop Mechanics**

Follow this specification step-by-step. Write clean, modular, production-ready code with complete types and error handling. Do not leave placeholder stubs (`TODO` or `pass`).

---

## PILLAR 1: SECURITY HARDENING (BACKEND)

### Task 1.1: Environment & Token Security
- File: `apps/api/app/core/config.py`
  - Disallow default `"change-me"` secret in non-development environments. Require a valid 256-bit secret from `JWT_SECRET_KEY`.
  - Introduce `REFRESH_TOKEN_EXPIRE_DAYS = 30` and reduce `ACCESS_TOKEN_EXPIRE_MINUTES = 15`.
- File: `apps/api/app/core/security.py`
  - Create dual token issuance: `create_access_token(subject)` and `create_refresh_token(subject)`.
  - Add standard JWT claims: `iat`, `exp`, `jti` (unique UUID), `sub`.
- File: `apps/api/app/modules/auth/`
  - Add a `RefreshToken` database model or Redis revocation blocklist to invalidate stolen tokens immediately upon logout or password rotation.

### Task 1.2: Rate Limiting & CPU-Exhaustion Mitigation (Argon2 DoS)
- Install `slowapi` in `apps/api/requirements.txt`.
- Configure `Limiter` in `apps/api/app/core/rate_limit.py` using IP / user key.
- Apply strict rate limits:
  - `POST /api/v1/auth/login`: 5 attempts / minute per IP.
  - `POST /api/v1/auth/register`: 3 attempts / minute per IP.
  - Return HTTP 429 with `{"detail": "Rate limit exceeded. Protocol cooldown active."}`.

### Task 1.3: Secure File Uploads & Magic Header Verification
- File: `apps/api/app/modules/admin/router.py`
  - Replace naive file extension checking. Validate file magic headers using `python-magic` or image byte inspection.
  - Allow strictly: `image/jpeg`, `image/png`, `image/webp`. Reject SVGs or polyglot files.
  - Make Vercel Blob optional: Check if `BLOB_STORE_ID` and OIDC are configured; if not, fall back cleanly to local media storage (`apps/api/uploads`) or S3-compatible storage rather than crashing.

### Task 1.4: SQL Wildcard Sanitization & Search Index
- File: `apps/api/app/modules/products/repository.py`
  - Escape `%`, `_`, and `\` before querying `ilike`.
  - Prevent full table scan DoS.
- File: `apps/api/app/main.py`
  - Add middleware injecting security headers on every response:
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: DENY`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; ...`

---

## PILLAR 2: CORE E-COMMERCE ENGINE & DATABASE SCHEMA

### Task 2.1: Alembic Migration (`0003_ecommerce_core.py`)
Create a new migration and SQLAlchemy models for:
1. `ProductVariant`:
   - `id: UUID` (PK)
   - `product_id: UUID` (FK -> `products.id` ondelete CASCADE)
   - `sku: str` (unique, e.g. `FSC-VSD-BLK-M`)
   - `size: str` (e.g. `XS`, `S`, `M`, `L`, `XL`, `OS`)
   - `color: str` (e.g. `Void Black`, `Signal Red`, `Steel Grey`)
   - `stock: int` (default 0, non-negative)
   - `price_override: Decimal | None`
2. `Address`:
   - `id: UUID` (PK)
   - `user_id: UUID | None` (FK -> `users.id` ondelete SET NULL)
   - `full_name: str`, `phone: str`, `email: str`
   - `line1: str`, `line2: str | None`
   - `city: str`, `state: str`, `postal_code: str`, `country: str` (default `IN`)
3. `Order`:
   - `id: UUID` (PK)
   - `order_number: str` (unique, e.g. `FS-849201`)
   - `user_id: UUID | None` (FK -> `users.id`)
   - `shipping_address_id: UUID` (FK -> `addresses.id`)
   - `status: Enum('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')`
   - `subtotal: Decimal`, `shipping_fee: Decimal`, `tax_amount: Decimal`, `total_amount: Decimal`
   - `currency: str` (default `INR`)
   - `payment_gateway: str` (e.g. `razorpay`, `stripe`)
   - `payment_gateway_order_id: str | None`
   - `payment_id: str | None`
   - `created_at`, `updated_at`
4. `OrderItem`:
   - `id: UUID` (PK)
   - `order_id: UUID` (FK -> `orders.id` ondelete CASCADE)
   - `variant_id: UUID` (FK -> `product_variants.id`)
   - `product_name: str`, `size: str`, `color: str | None`
   - `unit_price: Decimal`, `quantity: int`, `total_price: Decimal`

### Task 2.2: Concurrency-Safe Order Creation & Inventory Lock
- File: `apps/api/app/modules/orders/service.py`
  - In `create_order(db, order_data)`:
    - Use `SELECT ... FOR UPDATE` row locks on `ProductVariant` to prevent race conditions:
      ```python
      variant = db.scalar(
          select(ProductVariant)
          .where(ProductVariant.id == item.variant_id)
          .with_for_update()
      )
      if not variant or variant.stock < item.quantity:
          raise HTTPException(status_code=400, detail=f"Insufficient inventory for SKU: {variant.sku}")
      variant.stock -= item.quantity
      ```
    - Recalculate all unit prices and subtotals strictly from database records. Reject any client-provided price.
    - Calculate GST/tax and shipping based on postal code and subtotal.

### Task 2.3: Verified Payment Gateway Integration & Webhook Handler
- Implement Razorpay / Stripe backend service:
  - `POST /api/v1/orders/initiate`: Creates pending Order in DB + registers gateway order with Razorpay/Stripe, returning `gateway_order_id`, `amount`, `currency`, and `key_id`.
  - `POST /api/v1/orders/webhook`:
    - Reads raw payload and checks `X-Razorpay-Signature` using `hmac.new(webhook_secret, body, sha256)`.
    - If valid and event is `order.paid`, transitions Order status to `PAID` and logs `payment_id`.
    - If signature fails, returns HTTP 403.

---

## PILLAR 3: FRONTEND STORE & CHECKOUT OVERHAUL

### Task 3.1: Variant-Aware Cart Store
- File: `apps/web/src/stores/cartStore.ts`
  - Upgrade `CartItem` interface:
    ```typescript
    export interface CartItem {
      variantId: string;
      productId: string;
      name: string;
      size: string;
      color?: string;
      price: string;
      currency: string;
      image: string | null;
      quantity: number;
      maxStock: number;
    }
    ```
  - Enforce `quantity <= maxStock` in `addItem` and `updateQuantity`.

### Task 3.2: Product Page Variant Selector
- File: `apps/web/src/pages/store/ProductPage.tsx`
  - Add Size Selector chips (`XS`, `S`, `M`, `L`, `XL`).
  - Disable sizes with `stock === 0` (show strikethrough and label "DEPLETED").
  - Update displayed SKU, price, and stock counter dynamically based on selected variant.
  - Add a "Size & Fit Guide" popover modal with measurements in centimeters and inches.

### Task 3.3: Production 3-Step Checkout Page
- File: `apps/web/src/pages/store/CheckoutPage.tsx`
  - Replace the static UPI QR code with a professional checkout flow:
    1. **Shipping Form:** Full Name, Phone, Email, Address Line 1 & 2, City, State, PIN code. Add real-time PIN code validation.
    2. **Order Review:** Items list, Subtotal, Shipping (Free over ₹3,000, else ₹150), GST (18%), Final Total.
    3. **Payment Initiation:**
       - "Pay with UPI / Cards / NetBanking" button triggers the secure Razorpay Checkout modal with the backend-issued `gateway_order_id`.
       - On success, redirect to `/order-confirmed/:orderNumber`.
       - Provide fallback deep-links for mobile browsers (`gpay://`, `phonepe://`).

### Task 3.4: Order Confirmation & Tracking Pages
- Create `apps/web/src/pages/store/OrderConfirmationPage.tsx`:
  - Shows animated checkmark, unique `order_number`, summary, delivery address, and estimated arrival date.
- Create `apps/web/src/pages/store/OrderTrackingPage.tsx`:
  - Terminal-style timeline: `[01: ORDER PLACED] -> [02: ENCRYPTED & PACKED] -> [03: IN TRANSIT] -> [04: DELIVERED]`.

---

## PILLAR 4: IMMERSIVE ANIMATIONS & TASTEFUL CYBER-AESTHETICS

### Task 4.1: Phosphor Decrypt Scramble Component
- Create `apps/web/src/components/ui/DecryptText.tsx`:
  - On mouse hover, text rapidly shuffles through random glyphs (`01_X/[]{}*#+=~`) for 120ms before locking into the target string.
  - Apply to Product Titles, Hero eyebrow, and Navigation links.

### Task 4.2: Blueprint / Technical Spec Mode on PDP
- File: `apps/web/src/pages/store/ProductPage.tsx`
  - Add an "Inspect Specs / X-Ray Mode" button.
  - When toggled, product image converts to high-contrast technical blueprint with inverted colors and SVG grid lines.
  - Show floating HUD badges pointing to garment details:
    - Fabric Density: `420 GSM Carbon-Washed Terry`
    - Hardware: `YKK Matte-Black Waterproof Zips`
    - Seams: `Reinforced Bar-Tack Seams`

### Task 4.3: Subtle Web Audio Tactile Feedback
- Create `apps/web/src/lib/sound.ts`:
  - Use the native Web Audio API to synthesize low-frequency tactile clicks (no heavy MP3 downloads):
    - `playTactileClick()`: 80Hz sine click (35ms duration) for buttons/toggles.
    - `playDecryptBeep()`: 1200Hz soft micro-chirp for terminal interactions.
  - Include a global audio toggle in the footer (`AUDIO: [MUTED / LIVE]`), defaulting to MUTED.

### Task 4.4: Command Palette / Terminal Shopping Mode
- Create `apps/web/src/components/terminal/TerminalModal.tsx`:
  - Pressing `Ctrl + K` or `~` opens a sleek floating command interface.
  - Commands supported:
    - `help`: Lists commands.
    - `list [category]`: Displays matching products.
    - `add <slug> <size>`: Directly adds to cart.
    - `bag`: Shows current items.
    - `checkout`: Navigates to checkout.
    - `exit`: Closes HUD.

### Task 4.5: Custom Cursor Polish & Accessibility Fix
- File: `apps/web/src/components/cursor/CustomCursor.tsx` & `apps/web/src/styles/global.css`:
  - Do not hide cursor over `input`, `textarea`, and `select` (`cursor: text !important`).
  - Add `pointer-events: none` on cursor layers.
  - Elevate `--color-steel` from `#7b808c` to `#9da3b4` for WCAG AA compliance (contrast ratio >= 4.5:1).

---

## PILLAR 5: BRAND UNIFICATION & SCARCITY ENGINE

### Task 5.1: Unified Brand Messaging
- Remove disjointed casual copy. Align all titles and descriptions with **Cyberpunk Couture / Dystopian Streetwear**:
  - Reframe ethnic drapes as **"Neo-Heritage Drapes: Traditional Drape Architecture Engineered in Technical Matte Silks"**.
  - Update hero banners to emphasize limited protocol drops.

### Task 5.2: Protocol Drop Countdown Banner
- Create `apps/web/src/components/home/DropCountdown.tsx`:
  - Displays: `NEXT PROTOCOL: [DROP 002 // CIPHER RUN] — RELEASING IN 03D 14H 22M 10S`.
  - When countdown reaches 0, unlocked items automatically switch to `PUBLISHED` status.

### Task 5.3: Steganographic Cipher Discount System
- File: `apps/web/src/components/cart/CartDrawer.tsx`
  - Add a "Passkey / Promo Code" input field styled like an encryption key input.
  - If the user enters the secret deciphered key (e.g. `ZERODAY-26`), apply a 20% discount with an alert: `ACCESS GRANTED: PROTOCOL DISCOUNT APPLIED (-20%)`.

---

## VERIFICATION & SMOKE TEST CHECKLIST

Ensure the following tests pass upon completion:
1. `pytest apps/api/tests` passes without errors.
2. `POST /api/v1/auth/login` blocks rapid brute-force attempts after 5 requests with HTTP 429.
3. Database migration `alembic upgrade head` applies cleanly.
4. Product page permits choosing sizes (`S`, `M`, `L`), displays stock per variant, and prevents adding out-of-stock items.
5. Checkout form captures customer name, address, and PIN code; initiates payment with validated server-side order total.
6. Webhook correctly verifies HMAC signature and updates order status.
7. Lighthouse accessibility score $\ge 95$.
