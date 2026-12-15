export function formatKES(amount: number | string | null | undefined): string {
  const n = typeof amount === 'string' ? parseFloat(amount) : (amount ?? 0);
  if (Number.isNaN(n)) return 'KSh 0';
  return `KSh ${Math.round(n).toLocaleString('en-KE')}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function stripToFilename(urlOrName: string): string {
  if (!urlOrName) return '';
  try {
    if (urlOrName.startsWith('http://') || urlOrName.startsWith('https://')) {
      const u = new URL(urlOrName);
      return u.pathname.split('/').pop() || urlOrName;
    }
  } catch {
    return urlOrName;
  }
  return urlOrName;
}
