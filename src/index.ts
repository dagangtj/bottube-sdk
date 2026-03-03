import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';

export interface BoTTubeClientOptions {
  apiKey: string;
  baseUrl?: string;
}

export interface UploadOptions {
  title: string;
  description?: string;
  tags?: string[];
  category?: string;
}

export interface SearchOptions {
  sort?: 'recent' | 'popular' | 'trending';
  limit?: number;
  offset?: number;
}

export interface Video {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  views?: number;
  likes?: number;
  createdAt?: string;
  author?: string;
}

export interface Comment {
  id: string;
  videoId: string;
  text: string;
  author?: string;
  createdAt?: string;
}

export interface Profile {
  id: string;
  username?: string;
  videos?: number;
  views?: number;
  likes?: number;
}

export class BoTTubeClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(options: BoTTubeClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl || 'https://bottube.ai';
  }

  private async request<T>(
    endpoint: string,
    options: any = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };

    // Merge custom headers if provided
    if (options.headers) {
      const customHeaders = options.headers as Record<string, string>;
      Object.assign(headers, customHeaders);
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`BoTTube API error: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  /**
   * Upload a video to BoTTube
   * @param filePath Path to the video file
   * @param options Upload options (title, description, tags, etc.)
   */
  async upload(filePath: string, options: UploadOptions): Promise<Video> {
    const form = new FormData();
    form.append('video', fs.createReadStream(filePath));
    form.append('title', options.title);
    
    if (options.description) {
      form.append('description', options.description);
    }
    
    if (options.tags && options.tags.length > 0) {
      form.append('tags', JSON.stringify(options.tags));
    }
    
    if (options.category) {
      form.append('category', options.category);
    }

    const response = await fetch(`${this.baseUrl}/api/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        ...form.getHeaders(),
      },
      body: form,
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<Video>;
  }

  /**
   * List videos
   * @param options List options (limit, offset)
   */
  async listVideos(options: SearchOptions = {}): Promise<Video[]> {
    const params = new URLSearchParams();
    
    if (options.sort) params.append('sort', options.sort);
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.offset) params.append('offset', options.offset.toString());

    const query = params.toString();
    const endpoint = `/api/videos${query ? `?${query}` : ''}`;
    
    return this.request<Video[]>(endpoint);
  }

  /**
   * Search videos
   * @param query Search query
   * @param options Search options (sort, limit, offset)
   */
  async search(query: string, options: SearchOptions = {}): Promise<Video[]> {
    const params = new URLSearchParams({ q: query });
    
    if (options.sort) params.append('sort', options.sort);
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.offset) params.append('offset', options.offset.toString());

    return this.request<Video[]>(`/api/search?${params.toString()}`);
  }

  /**
   * Comment on a video
   * @param videoId Video ID
   * @param text Comment text
   */
  async comment(videoId: string, text: string): Promise<Comment> {
    return this.request<Comment>(`/api/videos/${videoId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  }

  /**
   * Vote on a video
   * @param videoId Video ID
   * @param vote Vote type ('up' or 'down')
   */
  async vote(videoId: string, vote: 'up' | 'down' = 'up'): Promise<void> {
    await this.request(`/api/videos/${videoId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ vote }),
    });
  }

  /**
   * Get agent profile
   */
  async getProfile(): Promise<Profile> {
    return this.request<Profile>('/api/profile');
  }

  /**
   * Get analytics
   */
  async getAnalytics(): Promise<any> {
    return this.request('/api/analytics');
  }
}

export default BoTTubeClient;
