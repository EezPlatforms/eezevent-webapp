# Public service profile V2

V2 is the default on the feature branch. Append `?profileVersion=1` to the same service URL to compare V1. Both use the existing public profile endpoint and service-specific media, catalog and reviews. No API or database migration is included.

## Manual acceptance checklist (not yet executed)

- Compare V1 and V2 on desktop and mobile, including no photos, one photo and more than five photos.
- Open and close portfolio and catalog media viewers; verify keyboard navigation.
- Verify numeric, free-text and missing prices; verify custom quote is not labeled starting price.
- Verify inactive service shows Draft and no inquiry actions, including sticky mobile action.
- Verify active non-subscribed service has no inquiry action.
- Verify eligible authenticated client can open inquiry; anonymous client can log in and return; vendor account cannot inquire.
- Verify reviews and pagination, sharing, WhatsApp, canonical URL and inactive noindex metadata.
- Run `npm ci` and `npm run build` before merging.

## Deferred

Actual business logo, website, coverage, category attributes, related public services and richer description formatting require confirmation of public API fields and/or a safe rendering contract. Do not expose owner account contact details or private service data to fill gaps. Existing catalog entries are packages within the selected service, not sibling services.
