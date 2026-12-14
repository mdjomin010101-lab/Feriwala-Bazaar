# Project memory

## Product intent & audience

- "Feriwala Bazaar" (fixed name, never change): a Bangladesh marketplace for second-hand **electronic items only**; website + installable Android app (PWA) built from the same site.
- Tagline (fixed): "Buy and sell second-hand items from local sellers. Post your listing for just 50 taka."
- Audience: Bangladeshi buyers/sellers. Listing fee is 50 taka for ads priced ≥ 5,000 taka.
- Categories locked to exactly six: Mobile Phones; TVs (incl. LED); Fridges; Laptops & Computers; Motorcycles; Other Electronics/Electric. No non-electronic goods, no extra categories.
- Location model: all 64 districts, each with areas. Buyers filter by district + area.
- Parts 1–3 complete: bilingual home with category drawer/search/filters; accounts, ad posting, fees, approval, listing pages; settings, chat, admin panel.
- Post-Part-3 addition: chat now supports photo and voice messages alongside text.

## Brand personality & voice

- Bright, colourful, professional, local-trust feel — not minimalist monochrome.
- Bilingual throughout: every label, category, district, and area name has English and Bangla variants.

## Visual design & UX direction

- Logo: colourful, realistic frame with smartphone, laptop, LED TV, motorcycle in sky-blue/orange; used as app icon and favicon.
- Mobile-first PWA UX: Android install banner, side category icon → drawer, top search bar, floating orange "Post Ad" button (bottom-right).
- Settings opens from a gear icon on the home screen; hamburger menu gives quick links (settings, my ads, my chats, sign out). Sign-in from header account icon.
- Listing detail page: swipeable photo gallery, price, location, category, posting date, description, Call / SMS / Chat contact buttons.
- Admin panel: dark-themed, three tabs (Pending ads / Users / Chats), shield icon entry on home screen.
- Chat screen: image button beside the message box for photos (picture bubbles); microphone button replaces the send area when the text box is empty — press-and-hold to record (red "recording" indicator + stop button), release to send; receiver plays voice messages with an inline audio player.
- Patterns to keep: drawer navigation, cascading district → area dropdowns, live search-as-you-type, floating action button for posting.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react, `@/` alias; no extra UI/icon packages per `.bolt/prompt`.
- Custom in-app routing hook; screens wired via props. Central `LanguageContext`; all data rows store EN + Bangla names. Data lives in database tables (categories, districts, areas).
- Auth: Supabase — Google (Gmail account picker) and phone number + 6-digit SMS OTP; providers must be enabled in Supabase dashboard. Only signed-in sellers can post.
- Ads: photos 1–10, uploaded to site storage; title, category, district, area, price, description, contact number. Electronics-only enforced by the fixed category set.
- Fee rule: price < 5,000 taka → free, auto-live. Price ≥ 5,000 taka → 50 taka fee via Nagad "Send Money" to the owner's number; seller enters the Nagad Transaction ID in the form. No automatic gateway; admin verifies manually. Never store the payment number in memory — keep it in secure config only.
- Approval statuses: free ads auto-live; paid ads "Pending" until admin approval — DB-enforced (a seller self-approval permission hole was found and tightened).
- Settings: profile edits (name, photo, phone, address) with picture uploader, change password, language switch, History, My ads.
- My ads rule: seller can mark ads sold; deletion allowed only if not sold — DB-enforced. Deleting frees the seller to post a new ad.
- Chat: per-listing private conversations with live updates. Extended to support photos and voice messages: dedicated storage bucket for chat files; message records carry a type. No deletion or editing of any messages (text, photo, voice) by users — full history permanently retained and admin-visible. Voice recording is press-and-hold (mouse/touch). Blocked users/chats can read but not send.
- Admin panel (owner only, DB-enforced): approve/reject pending paid ads (shows Nagad Transaction ID), block/unblock user accounts, read any conversation in full, block chats.
- **First account to sign up automatically becomes the admin** — the owner should sign in first with their own Google account to claim it.
- Seed-data bug fixed earlier: areas table was empty due to a corrupted Bangla string in the seed migration; re-run seeded 65 area rows; bogus 64th district corrected to Manikganj.

## Open questions & assumptions

- Google sign-in and phone OTP must be enabled in Supabase before they work.
- Moderation/spam policy for paid listings and non-electronics enforcement beyond the category picker not specified.
- Exact area lists per district may need expansion/correction (currently 65 rows).
- PWA offline strategy caches previously seen pages only; deeper offline support untested.
- Refunds/verification failures (bad Nagad Transaction ID) flow still undefined.
- Admin claim via first sign-up is a convenience mechanism; no manual admin-promotion path exists if another user signs up first.
- Voice recording is press-and-hold only; a tap-to-toggle hands-free mode was noted as a future refinement.
- Admin panel chat preview currently shows photo/voice messages as entries openable in the full chat rather than rendering media inline; inline preview may be added later.