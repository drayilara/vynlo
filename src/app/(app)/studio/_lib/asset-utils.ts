/** Display source — cover first, original fallback */
export function getDisplaySrc(asset: { coverSrc?: string; src: string }): string {
  return asset.coverSrc || asset.src;
}

/** Download the original asset file (fetches as blob to force download instead of navigating) */
export async function downloadAsset(asset: { src: string; kind: string; id: string }): Promise<void> {
  try {
    const res = await fetch(asset.src);
    const blob = await res.blob();
    const ext = asset.kind === 'video' ? 'mp4' : 'png';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vynlo-${asset.kind}-${asset.id.slice(0, 8)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // Fallback: open in new tab if fetch fails (e.g., CORS)
    window.open(asset.src, '_blank');
  }
}
