import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CANDID_PORTRAITS, palette, radii, shadows } from '../theme';
import { CameraPhotoIcon, EyePreviewIcon } from './Icons';
import { ScalePressable } from './ScalePressable';
import { SquirclePhoto } from './SquirclePhoto';

interface Props {
  avatarUrl: string;
  onChange: (url: string) => void;
}

export const PhotoPickerRow: React.FC<Props> = ({ avatarUrl, onChange }) => {
  const [previewBlurred, setPreviewBlurred] = useState(false);

  const handlePickFromLibrary = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.55,
        base64: true,
      });

      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        if (asset.base64) {
          const mime = asset.mimeType || 'image/jpeg';
          onChange(`data:${mime};base64,${asset.base64}`);
        } else if (asset.uri) {
          onChange(asset.uri);
        }
      }
    } catch (err) {
      console.warn('Image picker failed:', err);
    }
  };

  return (
    <View style={[styles.card, shadows.card]}>
      <View style={styles.previewRow}>
        <SquirclePhoto
          uri={avatarUrl || CANDID_PORTRAITS[0]}
          size={98}
          height={120}
          blurred={previewBlurred}
          badgeText="89%"
        />

        <View style={styles.actionsCol}>
          <ScalePressable
            haptic="medium"
            style={[styles.uploadBtn, shadows.primaryBtn]}
            onPress={handlePickFromLibrary}
          >
            <CameraPhotoIcon color="#FFFFFF" size={16} />
            <Text style={styles.uploadBtnText}>Upload portrait</Text>
          </ScalePressable>

          <ScalePressable
            style={styles.blurToggleBtn}
            onPress={() => setPreviewBlurred((b) => !b)}
          >
            <EyePreviewIcon
              color={palette.primary}
              size={15}
              crossed={!previewBlurred}
            />
            <Text style={styles.blurToggleText}>
              {previewBlurred ? 'View clear photo' : 'Preview <100% blur'}
            </Text>
          </ScalePressable>

          <Text style={styles.hint}>
            Hidden behind frosted glass until you both make it 100%.
          </Text>
        </View>
      </View>

      <View style={styles.presetDivider} />
      <Text style={styles.presetLabel}>Or choose a studio portrait</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetScroll}
      >
        {CANDID_PORTRAITS.map((url) => {
          const active = avatarUrl === url;
          return (
            <ScalePressable key={url} onPress={() => onChange(url)}>
              <Image
                source={{ uri: url }}
                style={[styles.presetThumb, active && styles.presetThumbActive]}
              />
            </ScalePressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    marginBottom: 18,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  actionsCol: {
    flex: 1,
    gap: 8,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: palette.primary,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: radii.button,
  },
  uploadBtnText: {
    color: palette.textOnPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  blurToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: radii.button,
  },
  blurToggleText: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 11.5,
    lineHeight: 16,
  },
  presetDivider: {
    height: 1,
    backgroundColor: palette.border,
    marginTop: 14,
    marginBottom: 10,
  },
  presetLabel: {
    color: palette.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  presetScroll: {
    gap: 9,
  },
  presetThumb: {
    width: 50,
    height: 60,
    borderRadius: 12,
    opacity: 0.62,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  presetThumbActive: {
    opacity: 1,
    borderColor: palette.primary,
  },
});
