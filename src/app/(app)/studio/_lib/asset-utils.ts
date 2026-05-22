/** Display source — cover first, original fallback */
export function getDisplaySrc(asset: { coverSrc?: string; src: string }): string {
  return asset.coverSrc || asset.src;
}

/** Download the original asset file via server proxy to avoid CORS */
export async function downloadAsset(asset: { src: string; kind: string; id: string }): Promise<void> {
  const proxyUrl = `/api/download?url=${encodeURIComponent(asset.src)}`;
  const res = await fetch(proxyUrl);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);

  const blob = await res.blob();
  const ext = asset.kind === 'video' ? 'mp4' : 'png';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vynlo-${asset.kind}-${asset.id.slice(0, 8)}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
