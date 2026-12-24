# Owner venue space management

Open **Businesses → Manage business → Edit service → Spaces**. The Spaces tab
appears for the `VENUE_RENTALS` category. A newly created service, or a service
whose category has just been changed to Venue Rentals, must first be saved as a
venue before its inventory can be managed.

Owners and authorized team members can:

- Add and edit spaces with name, description, guest capacity, setup/cleanup minutes,
  and active status.
- Create booking options containing one or more spaces, with a capacity for the
  arrangement and an optional price per booking and currency. Selecting or changing
  spaces defaults capacity to their combined total; owners can then adjust it.
  Opening an existing option preserves its saved capacity until spaces change.
- Edit and deactivate options and spaces. Active options must be deactivated before
  their included spaces can be deactivated.

Each dialog saves immediately and independently from the service-details form.
Inactive records remain visible and editable. There are no hard deletes. Each
space can have one image, managed in its add/edit dialog; the Images and Catalog
tabs continue to manage service-level media.

The screen uses authenticated GET/POST/PUT requests under:

- `/business/service/{service_id}/spaces[/{space_id}]`
- `/business/service/{service_id}/booking-options[/{option_id}]`

Deploy the services backend containing migration `20261210_venue_inventory` and
the venue APIs before using these screens. This UI manages inventory definitions and customer inquiry selections. Quote and
contract arrangement editing and space reservation availability are subsequent work.

Validation: `node --test tests/*.test.mjs` and `npm run build`. The new unit tests
cover complete write payloads, numeric and decimal validation, selection rules,
and authenticated API contracts. Browser checks with mocked API responses cover
creation, combinations, editing, deactivation dependencies, venue-only tabs,
load-error retry, independent saves, and desktop/mobile layouts.

## Space images

Choose a JPG, PNG, or WebP image (up to 5 MB) in the space editor. A local preview
appears before saving; the saved image is displayed on the space card. Replace,
remove, or undo an image change in the same editor. Cancel discards pending image
changes. Images are optional.

Space details save before the image request. If an upload fails, the editor keeps
the saved space ID and selected file, allowing Save space to retry without
creating another space. The existing image remains until replacement succeeds.

Image upload/removal use authenticated multipart POST / DELETE requests at
`/business/service/{service_id}/spaces/{space_id}/image`. Apply backend migration
`20261210_venue_space_images` before deploying this UI. Storage object keys stay on
the backend; the webapp receives temporary image URLs.

## Public venue profile

Both public profile layouts display active inventory in separate **Venue spaces**
and **Booking options** sections with their own navigation links, with photos, guest capacities, descriptions, included-space
names, and option pricing. Space photos can be opened in the existing image
viewer. The public profile reads this information from the public service
response; it never calls the owner-only inventory endpoints.

Spaces and options do not need to be recreated as catalog items. Existing catalog
packages continue to display separately. Older backend responses without venue
inventory are supported, and other service categories do not show this section.

Any space or option card opens its details, including items without images. The
Venue spaces popup navigates only spaces, and the Booking options popup navigates
only booking options. Previous/Next, keyboard arrows, and swipe navigation stay
within the selected group; image-free items still show their details.

Spaces without photos show a shared room-icon placeholder in public cards, owner
cards, the space editor, and the public popup. The placeholder uses theme colors
and reserves the same image area to keep the layout consistent.

Venue spaces use a photo-card gallery. Booking options use full-width comparison
rows with single/combined-space labels, included-space chips, guest capacity, and
a separate price/details panel. On mobile the price panel moves below the option
information. Both layouts use shared theme tokens and keep the separate popups.

## Customer option selection — first slice

Customers can choose **Inquire about this option** on a booking-option row or in
its popup. The inquiry dialog carries the selected option, includes a dropdown to
change it or ask for help choosing, and defaults the requested guest count from
the selected event. It displays the requested arrangement before sending and the
server-saved snapshot after success. Selection is preserved in login, signup, and
new-event continuation links through the `bookingOption` query parameter.

The owner inquiry list and detail dialog show the requested option, spaces, and
guest count. Search includes option and space names. The backend validates the
selection and snapshots it; indicative prices are not automatically used as quote
amounts. General inquiries remain supported without selecting an option.

This implements customer selection through inquiry submission and owner review.
Vendor quote/contract selection editing is a following slice. Requests do not
reserve inventory. Backend migration `20261211_inquiry_venue_selection` is required
and has been applied to the local database.

Booking option details reuse photos from their linked spaces in a labeled collage. Every linked photo is shown; spaces without photos remain listed in the details. Missing or failed photos fall back to the existing placeholder when no images remain. Booking options do not require separate image uploads.

Inquiry popups fetch event-specific space and booking-option availability when opened and when the event changes. Confirmed bookings and calendar blocks disable affected options (including combined options sharing an occupied space). The UI handles loading, failures with retry, and stale responses; an unavailable preselected option must be changed or replaced with a general inquiry. Inquiry creation rechecks a selected option and returns HTTP 409 if it became unavailable. This check does not reserve inventory.

## Public availability calendar

Public profiles display a monthly calendar only for an active service with `show_availability=true`. Anonymous `GET /business/public/service/{id-or-slug}/availability-calendar?month=YYYY-MM` returns the month, timezone, public booking-option IDs/names, and daily `booked`/`free` states with anonymous `booked_ranges` containing only start/end times and a booked flag. An optional `booking_option_id` selects a valid active arrangement belonging to that venue. Hidden, inactive, unverified, and deleted-owner profiles return 404; calendar responses use `private, no-store`. The response model excludes booking/customer IDs, event names, messages, and calendar-block reasons. Anonymous occupied time ranges are intentionally public when availability sharing is enabled.

The calendar uses the service/business ZIP timezone (UTC fallback), with local midnight and daylight-saving boundaries. Signed/confirmed inquiries and manual calendar blocks affect status; cancelled inquiries and pending contracts do not reserve dates. Month cells say Has bookings or No bookings. Selecting a date shows merged anonymous occupied time ranges, clipped to that local date; touching/overlapping ranges are merged independently per public space, without revealing individual event boundaries. Overnight ranges identify next-day midnight. The default venue view covers all booking options and explains that bookings may affect only some spaces. Selecting a particular active option filters bookings by intersection with its included spaces, using immutable booked space snapshots; legacy selections and whole-service calendar blocks cover the venue. Other service categories retain the existing business-wide conflict policy. Unlisted times are not advertised as confirmed free hours because business hours are not configured. Monthly data is fetched in a bounded batch, never once per day.

Web (both profile layouts) and mobile support month navigation, booking-option selection, loading, retry, stale-response protection, and timezone display. No database migration is required.

The earlier `afternoon` and `evening` fields remain for older clients, but both current UIs use selectable month dates and anonymous booked ranges instead of fixed sessions. Web keeps month controls/grid compact, shows selected-day details beside the month on desktop and below it on small screens, and uses the venue timezone. Mobile displays the selected-day details below the grid.

Each booked range includes `spaces` (active public space IDs/names only) and a `scope` (`spaces`, `entire_venue`, `unspecified`, or `service`). Different rooms retain their actual occupied intervals; rooms with identical merged intervals share one displayed row. Legacy venue bookings and service-wide blocks are labeled Entire venue. Bookings for hidden or retired rooms never reveal those names. Both web and mobile show the affected space names beneath each timeframe.

## Public profile layout

The default web profile uses a venue summary and five-photo gallery, sticky section navigation, a main content column ordered overview → spaces → availability → booking options → packages → reviews, and a sticky quote/contact sidebar. Mobile web moves the quote card above the overview and keeps an inquiry action available at the bottom. Spaces use compact thumbnail cards; booking options use separate compact comparison cards and reuse included-space photos in their detail popup. The calendar adapts to its actual content-column width using container queries.

The quote sidebar does not collect event dates, guest counts, or event types. Hosts choose or create an event in the existing inquiry dialog; event-specific option availability and submission validation remain in place. Signed-out visitors use Sign in to EezEvent with a profile/inquiry return path. Only stored capacity, specialties, photos, prices, and real review data are displayed; no reference-image amenities, awards, or response-time claims are added. The explicit legacy `profileVersion=1` preview remains available.

Public calendar visibility additionally requires a current subscription that enables in-app inquiries (including valid trials). Free or expired public profiles retain their public information but omit the calendar and its web navigation link. The public profile exposes effective `show_availability=false` without changing the saved owner preference, and the calendar endpoint independently rechecks the owning business's subscription on every request, returning a noncached 404 when access is inactive. Web and mobile also require `can_receive_inquiries=true` before mounting or fetching the public calendar. Renewing access automatically restores the calendar if the saved visibility preference remains enabled.
