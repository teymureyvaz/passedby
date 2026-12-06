import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '../api';
import { palette, radii, shadows } from '../theme';
import { SpotifyPlaylistItem } from '../types';
import { CloseIcon, MusicNoteIcon, SpotifyWaveIcon } from './Icons';
import { ScalePressable } from './ScalePressable';

interface Props {
  playlists: SpotifyPlaylistItem[];
  onChange: (next: SpotifyPlaylistItem[]) => void;
}

export const SpotifyPlaylistInput: React.FC<Props> = ({
  playlists,
  onChange,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImport = async () => {
    const clean = urlInput.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError('');
    try {
      const parsed = await api.parseSpotifyPlaylist(clean);
      const filtered = playlists.filter(
        (p) => p.playlist_id !== parsed.playlist_id
      );
      onChange([...filtered, parsed]);
      setUrlInput('');
    } catch (err: any) {
      setError(err.message || 'Could not import that Spotify link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, shadows.card]}>
      <View style={styles.labelRow}>
        <SpotifyWaveIcon color={palette.primary} size={18} />
        <Text style={styles.label}>Import Spotify Playlist</Text>
      </View>
      <Text style={styles.helper}>
        Paste any public Spotify playlist link—we’ll pull your actual songs &amp;
        artists straight into your AI profile.
      </Text>

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://open.spotify.com/playlist/..."
          placeholderTextColor={palette.textMuted}
          value={urlInput}
          onChangeText={setUrlInput}
          onSubmitEditing={handleImport}
        />
        <ScalePressable
          haptic="medium"
          disabled={!urlInput.trim() || loading}
          style={[styles.importBtn, shadows.primaryBtn]}
          onPress={handleImport}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.importBtnText}>Import</Text>
          )}
        </ScalePressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {playlists.length > 0 && (
        <View style={styles.cardsWrap}>
          {playlists.map((pl) => (
            <View
              key={pl.playlist_id || pl.url}
              style={styles.playlistCard}
            >
              {pl.cover_url ? (
                <Image source={{ uri: pl.cover_url }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, styles.coverFallback]}>
                  <MusicNoteIcon color={palette.primary} size={20} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.plName} numberOfLines={1}>
                  {pl.name}
                </Text>
                <Text style={styles.plMeta}>
                  {pl.track_count} tracks
                  {pl.top_artists.length > 0
                    ? ` · ${pl.top_artists.slice(0, 3).join(', ')}`
                    : ''}
                </Text>
                {pl.tracks.length > 0 && (
                  <Text style={styles.plSample} numberOfLines={1}>
                    {pl.tracks.slice(0, 3).join(' · ')}
                  </Text>
                )}
              </View>
              <ScalePressable
                style={styles.removeBtn}
                onPress={() =>
                  onChange(playlists.filter((x) => x.url !== pl.url))
                }
              >
                <CloseIcon color={palette.textSecondary} size={13} />
              </ScalePressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  label: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  helper: {
    color: palette.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  input: {
    flex: 1,
    backgroundColor: palette.bgSubtle,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.input,
    paddingHorizontal: 13,
    paddingVertical: 11.5,
    color: palette.text,
    fontSize: 13.5,
  },
  importBtn: {
    backgroundColor: palette.primary,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: radii.button,
  },
  importBtnText: {
    color: palette.textOnPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  error: {
    color: palette.primary,
    fontSize: 12,
    marginTop: 7,
  },
  cardsWrap: {
    marginTop: 12,
    gap: 9,
  },
  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 10,
    borderRadius: 14,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  cover: {
    width: 48,
    height: 48,
    borderRadius: 11,
  },
  coverFallback: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plName: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  plMeta: {
    color: palette.primary,
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  plSample: {
    color: palette.textSecondary,
    fontSize: 11.5,
    marginTop: 2,
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
