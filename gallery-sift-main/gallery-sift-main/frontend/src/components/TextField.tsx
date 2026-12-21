import { ComponentRef, ReactNode, useRef } from "react";
import { Platform, Pressable, StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from "react-native";

import { colors, fonts, radius, space } from "@/src/theme";

interface Props extends TextInputProps {
  leading?: ReactNode;
  trailing?: ReactNode;
  shape?: "pill" | "rounded";
  containerStyle?: StyleProp<ViewStyle>;
  fieldStyle?: StyleProp<ViewStyle>;
}

/** 40pt visual field inside a 48pt touch area, 14pt text. */
export function TextField({ leading, trailing, shape = "rounded", containerStyle, fieldStyle, style, ...rest }: Props) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={[styles.hit, containerStyle]} accessible={false}>
      <View style={[styles.field, { borderRadius: shape === "pill" ? radius.pill : radius.md }, fieldStyle]}>
        {leading}
        <TextInput ref={ref} placeholderTextColor={colors.muted} {...rest} style={[styles.input, style]} />
        {trailing}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { height: 48, justifyContent: "center" },
  field: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surfaceSecondary,
  },
  input: {
    flex: 1,
    height: 48,
    color: colors.onSurface,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 0,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as object) : {}),
  },
});
