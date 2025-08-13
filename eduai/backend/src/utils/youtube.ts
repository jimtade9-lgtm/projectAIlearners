import axios from 'axios';
import { ENV } from '../config/env';

export interface YoutubeResult { title: string; url: string }

export async function searchYoutubeSuggestions(query: string): Promise<YoutubeResult[]> {
  if (!ENV.YOUTUBE_API_KEY) {
    return [];
  }
  const params = new URLSearchParams({
    part: 'snippet',
    q: query,
    key: ENV.YOUTUBE_API_KEY,
    maxResults: '3',
    type: 'video'
  });
  const url = `https://www.googleapis.com/youtube/v3/search?${params.toString()}`;
  const res = await axios.get(url);
  const items = (res.data.items || []) as any[];
  return items.map((it) => ({
    title: it.snippet.title,
    url: `https://www.youtube.com/watch?v=${it.id.videoId}`
  }));
}