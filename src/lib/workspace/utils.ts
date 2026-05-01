export function getWorkspacePrefix(pathname: string): string {
  const match = pathname.match(/^\/workspace\/[^/]+/);
  return match ? match[0] : '';
}
