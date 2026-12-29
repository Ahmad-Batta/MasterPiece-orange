export function technologyError(names, name) {
  if (!name || [...name].length > 50 || names.length >= 20) return 'provider.technologyLimit';
  if (names.some((value) => value.toLowerCase() === name.toLowerCase())) return 'provider.technologyDuplicate';
  return '';
}

export function opportunityUpload(payload, cover, editing) {
  const body = new FormData();
  if (editing) body.append('_method', 'PUT');
  body.append('cover_image', cover);
  // JSON preserves punctuation and allows an empty list to clear existing requirements.
  for (const [key, value] of Object.entries(payload)) {
    if (Array.isArray(value)) body.append(key, JSON.stringify(value));
    else body.append(key, value ?? '');
  }
  return body;
}
