/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  user: {
    name: string;
  };
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
}

const APP_NAME = 'Snapflow';

export async function fetchTrendingTracks(): Promise<AudiusTrack[]> {
  try {
    const res = await fetch(`https://api.audius.co/v1/tracks/trending?app_name=${APP_NAME}`);
    if (!res.ok) throw new Error('Failed to fetch trending tracks');
    const json = await res.json();
    return json.data || json || [];
  } catch (err) {
    console.error('Audius trending error:', err);
    return [];
  }
}

export async function searchAudiusTracks(query: string): Promise<AudiusTrack[]> {
  if (!query.trim()) return fetchTrendingTracks();
  try {
    const res = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=${APP_NAME}`
    );
    if (!res.ok) throw new Error('Failed to search tracks');
    const json = await res.json();
    return json.data || json || [];
  } catch (err) {
    console.error('Audius search error:', err);
    return [];
  }
}

export function getAudiusStreamUrl(trackId: string): string {
  return `https://api.audius.co/v1/tracks/${trackId}/stream?app_name=${APP_NAME}`;
}
