import type { PluginTheme } from '@getpaseo/plugin';
import type { ReactNode } from 'react';
import type { PressableStateCallbackType, StyleProp, ViewStyle } from 'react-native';

import { Icon } from '@getpaseo/plugin/client/ui';
import { Pressable, Text, View } from 'react-native';

// The plugin UI kit (@getpaseo/plugin/client/ui) has no IconButton or Tooltip,
// so these mirror the host's own primitives (getpaseo/paseo, packages/app/src):
// - icon button: components/ui/icon-button-chrome.ts (28x28, radius md, fill interactionHighlight)
// - tooltip:     components/ui/tooltip.tsx (padding 4/8, radius xl, border 1, popover color, shadow md)
// - menu row:    components/ui/menu/menu-item.tsx (inset 4, padding 4/8, radius md)
// Colors the plugin theme does not carry are derived the way the host derives them.

type Colors = PluginTheme['colors'];
type State = PressableStateCallbackType & { hovered?: boolean };
export type TooltipSide = 'bottom' | 'top';

export const PET_MENU = {
  rowHeight: 32,
  spriteSize: 28,
  width: 288,
  // Host popover padding is 12px; keep a 4px menu inset.
  margin: -8,
  gap: 4
} as const;

export const RADIUS = 6;
export const ICON_BUTTON = 28;
const TOOLTIP_WIDTH = 200;

const channels = (color: string): number[] | null => {
  const hex = /^#([\da-f]{6})/i.exec(color);
  if (hex) return [0, 2, 4].map((i) => Number.parseInt(hex[1].slice(i, i + 2), 16));
  const rgb = /rgba?\(([^)]+)\)/i.exec(color);
  return rgb ? rgb[1].split(',').slice(0, 3).map(Number) : null;
};

export const isDark = (colors: Colors) => {
  const c = channels(colors.surface0);
  return c ? 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] < 128 : true;
};

/** theme.colors.interactionHighlight: the fill of a hovered icon button or menu row. */
export const hoverFill = (colors: Colors) =>
  isDark(colors) ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

/** A stronger fill for a selected segment, one step above hover. */
export const selectedFill = (colors: Colors) =>
  isDark(colors) ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.09)';

/** theme.colors.popover: surface2 in dark themes, surface0 in light ones. */
export const popoverFill = (colors: Colors) => (isDark(colors) ? colors.surface2 : colors.surface0);

export const Tooltip = ({
  colors,
  label,
  align = 'center',
  side = 'bottom'
}: {
  colors: Colors;
  label: string;
  align?: 'center' | 'end';
  side?: TooltipSide;
}) => (
  <View
    style={{
      position: 'absolute',
      width: TOOLTIP_WIDTH,
      ...(side === 'bottom' ? { top: ICON_BUTTON + 8 } : { bottom: ICON_BUTTON + 8 }),
      ...(align === 'end'
        ? { right: 0, alignItems: 'flex-end' }
        : { left: (ICON_BUTTON - TOOLTIP_WIDTH) / 2, alignItems: 'center' }),
      zIndex: 1000
    }}
    pointerEvents='none'
  >
    <View
      style={{
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: popoverFill(colors),
        shadowColor: 'rgba(0, 0, 0, 0.2)',
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 8,
        elevation: 8
      }}
    >
      <Text numberOfLines={1} style={{ fontSize: 14, color: colors.foreground }}>
        {label}
      </Text>
    </View>
  </View>
);

export const IconButton = ({
  colors,
  icon,
  label,
  onPress,
  disabled,
  tooltipAlign,
  tooltipSide
}: {
  colors: Colors;
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tooltipAlign?: 'center' | 'end';
  tooltipSide?: TooltipSide;
}) => (
  <Pressable
    style={(s: State) => ({
      width: ICON_BUTTON,
      height: ICON_BUTTON,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RADIUS,
      opacity: disabled ? 0.5 : 1,
      backgroundColor: !disabled && (s.hovered || s.pressed) ? hoverFill(colors) : 'transparent'
    })}
    accessibilityLabel={label}
    accessibilityRole='button'
    disabled={disabled}
    onPress={onPress}
  >
    {(s: State) => (
      <>
        <Icon
          color={s.hovered ? colors.foreground : colors.foregroundMuted}
          name={icon}
          size={14}
        />
        {s.hovered && !disabled && (
          <Tooltip align={tooltipAlign} colors={colors} label={label} side={tooltipSide} />
        )}
      </>
    )}
  </Pressable>
);

/** A menu row with Paseo's inset hover chip: the same fill as a hovered icon button. */
export const MenuRow = ({
  colors,
  onPress,
  disabled,
  height,
  style,
  accessibilityLabel,
  children
}: {
  colors: Colors;
  onPress: () => void;
  disabled?: boolean;
  height: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children: ReactNode;
}) => (
  <Pressable
    style={(s: State) => [
      {
        height,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 8,
        borderRadius: RADIUS,
        opacity: disabled ? 0.5 : 1,
        backgroundColor: !disabled && (s.hovered || s.pressed) ? hoverFill(colors) : 'transparent'
      },
      style
    ]}
    accessibilityLabel={accessibilityLabel}
    accessibilityRole='button'
    disabled={disabled}
    onPress={onPress}
  >
    {children}
  </Pressable>
);
