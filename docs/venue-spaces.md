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
