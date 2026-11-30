const platforms = [
  ['instagram', 'Instagram'],
  ['facebook', 'Facebook / Website'],
  ['twitter', 'X / Twitter'],
  ['linkedin', 'LinkedIn'],
];

export const vendorSocialLinks = (service = {}) => platforms.flatMap(([key, label]) => {
  const value = service[key]?.trim();
  if (!value) return [];
  try {
    const url = new URL(/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value)
      ? (value.startsWith('//') ? `https:${value}` : value)
      : `https://${value}`);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return [];
    return [{ key, label, href: url.href }];
  } catch {
    return [];
  }
});
