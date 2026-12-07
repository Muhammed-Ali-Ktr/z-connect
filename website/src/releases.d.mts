export type Platform = 'Windows' | 'Linux';
export interface ReleaseAsset {
  name: string;
  os: Platform;
  url: string;
  bytes: number | null;
  sha256: string | null;
}
export interface Release {
  version: string;
  date: string;
  notes: string;
  assets: ReleaseAsset[];
}
export function platform(ua?: string): Platform | null;
export function readReleases(manifest: unknown): Release[];
