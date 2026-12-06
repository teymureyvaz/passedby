import React, { useEffect, useRef, useState } from 'react';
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
import { CatalogItem } from '../types';
import {
  BookOpenIcon,
  CheckIcon,
  CloseIcon,
  FilmReelIcon,
  GlobeCompassIcon,
  LocationPinIcon,
  MusicNoteIcon,
  PlusIcon,
  SearchIcon,
} from './Icons';
import { ScalePressable } from './ScalePressable';

interface Props {
  label: string;
  helper?: string;
  category: 'music' | 'book' | 'movie' | 'city' | 'country' | 'language';
  placeholder: string;
  selected: string[];
  onChange: (next: string[]) => void;
  singleSelect?: boolean;
}

export const CatalogSearchPicker: React.FC<Props> = ({
  label,
  helper,
  category,
  placeholder,
  selected,
  onChange,
  singleSelect = false,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CatalogItem[]>([]);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open && !query.trim()) return;
    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const items = await api.searchCatalog(category, query.trim());
        if (!cancelled) {
          setResults(items);
        }
      } catch {
        if (!cancelled && query.trim()) {
          setResults([
            {
              id: `custom-${query}`,
              title: query.trim(),
              subtitle: 'Custom entry',
              image_url: '',
              value: query.trim(),
            },
          ]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 170);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [category, query, open]);

  useEffect(() => {
    return () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    };
  }, []);

  const renderCategoryIcon = (size = 16, color = palette.primary) => {
    switch (category) {
      case 'music':
        return <MusicNoteIcon color={color} size={size} />;
      case 'book':
        return <BookOpenIcon color={color} size={size} />;
      case 'movie':
        return <FilmReelIcon color={color} size={size} />;
      case 'city':
        return <LocationPinIcon color={color} size={size} />;
      default:
        return <GlobeCompassIcon color={color} size={size} />;
    }
  };

  const handlePick = (val: string) => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    if (singleSelect) {
      onChange([val]);
      setQuery('');
      setOpen(false);
      return;
    }
    if (selected.includes(val)) {
      onChange(selected.filter((x) => x !== val));
    } else {
      onChange([...selected, val]);
    }
    setQuery('');
  };

  const trimmed = query.trim();
  const hasExactMatch = results.some(
    (r) =>
      r.value.toLowerCase() === trimmed.toLowerCase() ||
      r.title.toLowerCase() === trimmed.toLowerCase()
  );

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        {renderCategoryIcon(16, palette.primary)}
        <Text style={styles.label}>{label}</Text>
      </View>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}

      <View style={[styles.searchBar, open && styles.searchBarFocused]}>
        <View style={{ marginRight: 10 }}>
          <SearchIcon
            color={open ? palette.primary : palette.textMuted}
            size={17}
          />
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          value={query}
          onFocus={() => {
            if (blurTimer.current) clearTimeout(blurTimer.current);
            setOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 200);
          }}
          onChangeText={(txt) => {
            setQuery(txt);
            if (!open) setOpen(true);
          }}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (trimmed) {
              handlePick(trimmed);
            } else {
              setOpen(false);
            }
          }}
        />
        {loading ? (
          <ActivityIndicator size="small" color={palette.primary} />
        ) : query.length > 0 ? (
          <ScalePressable style={styles.clearBtn} onPress={() => setQuery('')}>
            <CloseIcon color={palette.textSecondary} size={13} />
          </ScalePressable>
        ) : open ? (
          <ScalePressable
            style={styles.closeDropdownBtn}
            onPress={() => setOpen(false)}
          >
            <Text style={styles.closeDropdownText}>Done</Text>
          </ScalePressable>
        ) : null}
      </View>

      {open && (results.length > 0 || trimmed.length > 0) && (
        <View style={[styles.dropdown, shadows.card]}>
          <Text style={styles.dropdownCaption}>
            {trimmed ? 'Tap to select' : 'Popular · Type to search'}
          </Text>

          {results.slice(0, 6).map((item) => {
            const isAdded = selected.includes(item.value);
            return (
              <ScalePressable
                key={item.id}
                style={[styles.row, isAdded && styles.rowActive]}
                onPress={() => handlePick(item.value)}
              >
                {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.thumb} />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    {renderCategoryIcon(16, palette.primary)}
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.itemSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>

                <View
                  style={[styles.pickBadge, isAdded && styles.pickBadgeAdded]}
                >
                  {isAdded ? (
                    <CheckIcon color="#FFFFFF" size={14} />
                  ) : (
                    <PlusIcon color={palette.primary} size={14} />
                  )}
                </View>
              </ScalePressable>
            );
          })}

          {trimmed.length > 1 && !hasExactMatch && (
            <ScalePressable
              style={styles.row}
              onPress={() => handlePick(trimmed)}
            >
              <View style={styles.thumbPlaceholder}>
                <PlusIcon color={palette.primary} size={15} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>Add “{trimmed}”</Text>
                <Text style={styles.itemSub}>Custom entry</Text>
              </View>
            </ScalePressable>
          )}
        </View>
      )}

      {selected.length > 0 && (
        <View style={styles.selectedWrap}>
          {selected.map((val) => (
            <ScalePressable
              key={val}
              style={styles.selectedPill}
              onPress={() => onChange(selected.filter((x) => x !== val))}
            >
              <CheckIcon color={palette.primary} size={12} />
              <Text style={styles.selectedText} numberOfLines={1}>
                {val}
              </Text>
              <CloseIcon color={palette.primary} size={11} />
            </ScalePressable>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  label: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  helper: {
    color: palette.textSecondary,
    fontSize: 12.5,
    marginBottom: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.input,
    paddingHorizontal: 14,
    marginTop: 3,
  },
  searchBarFocused: {
    borderColor: palette.primary,
  },
  input: {
    flex: 1,
    paddingVertical: 12.5,
    color: palette.text,
    fontSize: 14.5,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeDropdownBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: palette.surfaceBlush,
  },
  closeDropdownText: {
    color: palette.primary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  dropdown: {
    marginTop: 8,
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  dropdownCaption: {
    color: palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  rowActive: {
    backgroundColor: palette.surfaceBlush,
  },
  thumb: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: palette.surfaceMuted,
  },
  thumbPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: palette.surfaceBlush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  itemSub: {
    color: palette.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  pickBadge: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickBadgeAdded: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  selectedWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  selectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  selectedText: {
    color: palette.primary,
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
});
