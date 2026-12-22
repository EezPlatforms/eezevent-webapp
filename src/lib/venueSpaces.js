const wholeNumber = (value, label, min = 1, max = 2147483647) => {
  const text = String(value ?? '').trim();
  const number = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(number) || number < min || number > max) {
    throw new Error(`${label} must be a whole number from ${min} to ${max}.`);
  }
  return number;
};
const commonPayload = draft => {
  const name = String(draft.name || '').trim();
  if (!name || name.length > 255) throw new Error('Enter a name with 1 to 255 characters.');
  const description = String(draft.description || '').trim();
  if (description.length > 10000) throw new Error('Description must be 10,000 characters or fewer.');
  return { name, description: description || null, capacity: wholeNumber(draft.capacity, 'Capacity'), active: Boolean(draft.active) };
};
export const venueSpacePayload = draft => ({
  ...commonPayload(draft),
  setup_minutes: wholeNumber(draft.setup_minutes, 'Setup time', 0, 10080),
  cleanup_minutes: wholeNumber(draft.cleanup_minutes, 'Cleanup time', 0, 10080),
});
export const venueOptionPayload = (draft, spaces) => {
  const payload = commonPayload(draft);
  const ids = draft.space_ids || [];
  if (!ids.length || ids.length > 100 || new Set(ids).size !== ids.length) throw new Error('Choose between 1 and 100 different spaces.');
  const selected = ids.map(id => spaces.find(space => space.id === id));
  if (selected.some(space => !space)) throw new Error('One of the selected spaces is no longer available. Reload the spaces and try again.');
  if (payload.active && selected.some(space => !space.active)) throw new Error('Activate the selected spaces before activating this booking option.');
  const amount = String(draft.price_amount ?? '').trim();
  const currency = String(draft.currency || '').trim().toUpperCase();
  if (amount && !/^\d{1,10}(\.\d{1,2})?$/.test(amount)) throw new Error('Enter a price of zero or more, with no more than two decimal places.');
  if (amount && !/^[A-Z]{3}$/.test(currency)) throw new Error('Enter a three-letter currency code, such as USD.');
  return { ...payload, space_ids: ids, price_amount: amount || null, currency: amount ? currency : null };
};
export const formatVenuePrice = option => {
  if (option.price_amount == null) return 'Custom quote';
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: option.currency }).format(Number(option.price_amount));
  } catch { return `${option.currency} ${option.price_amount}`; }
};

export const validateVenueSpaceImage = file => {
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (file.size === 0) throw new Error('Choose an image that is not empty.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Space images must be 5 MB or smaller.');
};

export const publicVenueInventory = profile => {
  if (profile?.service?.type !== 'VENUE_RENTALS') return { spaces: [], options: [] };
  const spaces = (Array.isArray(profile.venue_spaces) ? profile.venue_spaces : []).filter(space => space.active !== false);
  const ids = new Set(spaces.map(space => space.id));
  const options = (Array.isArray(profile.venue_booking_options) ? profile.venue_booking_options : []).filter(option =>
    option.active !== false && Array.isArray(option.space_ids) && option.space_ids.length > 0 && option.space_ids.every(id => ids.has(id)),
  );
  return { spaces, options };
};


export const venueViewerItems = (spaces, options) => ({
  spaces: spaces.map(space => ({
    id: `space-${space.id}`, url: space.image_url || null, title: space.name,
    notes: [`Up to ${space.capacity} guests`, space.description].filter(Boolean).join('\n\n'),
  })),
  options: options.map(option => ({
    id: `option-${option.id}`, url: null, title: option.name,
    notes: [
      `Up to ${option.capacity} guests`,
      `Included spaces: ${option.space_ids.map(id => spaces.find(space => space.id === id)?.name).filter(Boolean).join(', ')}`,
      option.description,
      `${formatVenuePrice(option)}${option.price_amount != null ? ' per booking' : ''}`,
    ].filter(Boolean).join('\n\n'),
  })),
});

// Preserve the option's space order; spaces without photos remain in the details.
export const bookingOptionImages = (option, spaces) => [...new Set(option?.space_ids || [])]
  .map(id => spaces.find(space => space.id === id))
  .filter(space => space?.image_url)
  .map(space => ({ id: space.id, name: space.name, url: space.image_url }));
