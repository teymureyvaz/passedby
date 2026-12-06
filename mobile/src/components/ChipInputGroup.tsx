import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { palette, radii, shadows } from '../theme';
import { CheckIcon, PlusIcon } from './Icons';
import { ScalePressable } from './ScalePressable';

interface Props {
  label: string;
  helper?: string;
  icon?: React.ReactNode;
  suggestions: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}

export const ChipInputGroup: React.FC<Props> = ({
  label,
  helper,
  icon,
  suggestions,
  selected,
  onChange,
  placeholder = 'Add your own...',
}) => {
  const [draft, setDraft] = useState('');

  const allItems = Array.from(new Set([...suggestions, ...selected]));

  const toggle = (item: string) => {
    if (selected.includes(item)) {
      onChange(selected.filter((x) => x !== item));
    } else {
      onChange([...selected, item]);
    }
  };

  const addCustom = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!selected.includes(clean)) {
      onChange([...selected, clean]);
    }
    setDraft('');
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        {icon}
        <Text style={styles.label}>{label}</Text>
      </View>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}

      <View style={styles.chipWrap}>
        {allItems.map((item) => {
          const active = selected.includes(item);
          return (
            <ScalePressable
              key={item}
              onPress={() => toggle(item)}
              style={[
                styles.chip,
                active && styles.chipActive,
                active && shadows.primaryBtn,
              ]}
            >
              {active && <CheckIcon color="#FFFFFF" size={13} />}
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item}
              </Text>
            </ScalePressable>
          );
        })}
      </View>

      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          value={draft}
          onChangeText={setDraft}
          returnKeyType="done"
          onSubmitEditing={addCustom}
        />
        <ScalePressable
          style={styles.addBtn}
          disabled={!draft.trim()}
          onPress={addCustom}
        >
          <PlusIcon color={palette.primary} size={15} />
          <Text style={styles.addBtnText}>Add</Text>
        </ScalePressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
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
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.chip,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  chipActive: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  chipText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '500',
  },
  chipTextActive: {
    color: palette.textOnPrimary,
    fontWeight: '700',
  },
  addRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 11,
  },
  input: {
    flex: 1,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.input,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: palette.text,
    fontSize: 14,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.surfaceBlush,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  addBtnText: {
    color: palette.primary,
    fontSize: 13.5,
    fontWeight: '700',
  },
});
