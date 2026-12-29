# Checklist (status = written, NOT yet executed; mark done only after `npm test` and a browser pass pass on your machine)
Backend written: signup/login/logout/me, forgot-password mock, profile, addresses, wishlist, server cart (+guest merge, coupon), checkout quote/place (FEFO stock, idempotency), orders (list, detail, cancel, reorder), simulated payments (attempt, cancel, idempotency), admin (auth, dashboard, customers, products, orders, refunds, payments, inventory, batches, audit logs), idempotent seed, E2E test file.
Frontend written: login, signup, forgot-password, account (profile/addresses/orders/wishlist), server-synced cart drawer, checkout, pay, order tracking, shop, admin console.
Not built: wishlist heart buttons on product cards, reviews/support APIs and UI, coupons admin screen, product image upload (URL only), real payment gateway, Trust Centre admin (COA) UI, product comparison, email/SMS delivery.

Cinematic landing (scroll-driven milk pour, category tiles, spotlight) ported into apps/web/components/cinematic and wired to the API. Run `npm install` again (adds gsap).
