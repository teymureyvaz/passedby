import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import {
  AppNotification,
  CatalogItem,
  ChatMessage,
  Encounter,
  SpotifyPlaylistItem,
  UserProfile,
} from './types';

const STORAGE_USER_ID = '@passedby:user_id';
const STORAGE_API_URL = '@passedby:api_url';

export function detectDefaultApiUrl(): string {
  if (Platform.OS === 'web') {
    return 'http://localhost:8010';
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:8010`;
    }
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8010';
  }
  return 'http://localhost:8010';
}

let currentApiBase = detectDefaultApiUrl();

export async function initApiConfig(): Promise<{ apiBase: string; savedUserId: string | null }> {
  const [savedUrl, savedUserId] = await Promise.all([
    AsyncStorage.getItem(STORAGE_API_URL),
    AsyncStorage.getItem(STORAGE_USER_ID),
  ]);
  if (savedUrl && savedUrl.trim()) {
    currentApiBase = savedUrl.trim().replace(/\/$/, '');
  } else {
    currentApiBase = detectDefaultApiUrl();
  }
  return { apiBase: currentApiBase, savedUserId };
}

export function getApiBase(): string {
  return currentApiBase;
}

export async function setApiBase(url: string): Promise<void> {
  const cleaned = url.trim().replace(/\/$/, '');
  currentApiBase = cleaned || detectDefaultApiUrl();
  if (cleaned) {
    await AsyncStorage.setItem(STORAGE_API_URL, currentApiBase);
  } else {
    await AsyncStorage.removeItem(STORAGE_API_URL);
  }
}

export async function saveActiveUserId(userId: string | null): Promise<void> {
  if (userId) {
    await AsyncStorage.setItem(STORAGE_USER_ID, userId);
  } else {
    await AsyncStorage.removeItem(STORAGE_USER_ID);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${currentApiBase}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson.detail) detail = String(errJson.detail);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  createUser: (payload: Record<string, unknown>) =>
    request<UserProfile>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (userId: string, payload: Record<string, unknown>) =>
    request<UserProfile>(`/api/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  searchCatalog: (
    category: 'music' | 'book' | 'movie' | 'city' | 'country' | 'language',
    q: string
  ) =>
    request<CatalogItem[]>(
      `/api/catalog/search?category=${encodeURIComponent(category)}&q=${encodeURIComponent(q)}`
    ),

  parseSpotifyPlaylist: (url: string) =>
    request<SpotifyPlaylistItem>('/api/spotify/parse-playlist', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),

  loginByEmail: (email: string) =>
    request<UserProfile>('/api/users/login', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  listRealUsers: () => request<UserProfile[]>('/api/users?include_simulated=false'),

  getUser: (userId: string) => request<UserProfile>(`/api/users/${userId}`),

  sendLocation: (userId: string, lat: number, lng: number) =>
    request<{ status: string; started_encounters: string[] }>(
      `/api/users/${userId}/location`,
      {
        method: 'POST',
        body: JSON.stringify({ lat, lng, auto_scan: true }),
      }
    ),

  listEncounters: (userId: string) =>
    request<Encounter[]>(`/api/users/${userId}/encounters`),

  getEncounter: (encounterId: string, viewerId: string) =>
    request<Encounter>(`/api/encounters/${encounterId}?viewer_id=${viewerId}`),

  tapIn: (encounterId: string, userId: string) =>
    request<Encounter>(`/api/encounters/${encounterId}/tap-in?user_id=${userId}`, {
      method: 'POST',
    }),

  sendMessage: (encounterId: string, senderUserId: string, content: string) =>
    request<ChatMessage>(`/api/encounters/${encounterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ sender_user_id: senderUserId, content }),
    }),

  listNotifications: (userId: string) =>
    request<AppNotification[]>(`/api/users/${userId}/notifications`),

  markNotificationsRead: (userId: string) =>
    request<{ status: string }>(`/api/users/${userId}/notifications/read-all`, {
      method: 'POST',
    }),
};

export function createUserWebSocket(
  userId: string,
  onEvent: (event: { type: string; data: any }) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let retryTimeout: ReturnType<typeof setTimeout> | null = null;
  let pingInterval: ReturnType<typeof setInterval> | null = null;

  const connect = () => {
    if (closed) return;
    const wsUrl = currentApiBase.replace(/^http/, 'ws') + `/ws/users/${userId}`;
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      onStatusChange?.(true);
      pingInterval = setInterval(() => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send('ping');
        }
      }, 20000);
    };

    ws.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        if (parsed.type && parsed.type !== 'pong') {
          onEvent(parsed);
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = () => {
      onStatusChange?.(false);
      if (pingInterval) clearInterval(pingInterval);
      if (!closed) {
        retryTimeout = setTimeout(connect, 2500);
      }
    };
  };

  connect();

  return () => {
    closed = true;
    if (retryTimeout) clearTimeout(retryTimeout);
    if (pingInterval) clearInterval(pingInterval);
    ws?.close();
  };
}
