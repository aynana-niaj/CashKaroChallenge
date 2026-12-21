import { Text, TextProps, TextStyle } from "react-native";

import { colors, fonts, textSize } from "@/src/theme";

type Variant = "display" | "title" | "heading" | "body" | "bodyMedium" | "caption" | "label";

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.semibold, fontSize: textSize.display, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fonts.semibold, fontSize: textSize.xxl, lineHeight: 30, letterSpacing: -0.4 },
  heading: { fontFamily: fonts.medium, fontSize: textSize.xl, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: textSize.base, lineHeight: 20 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: textSize.lg, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: textSize.sm, lineHeight: 16 },
  label: { fontFamily: fonts.medium, fontSize: textSize.base, lineHeight: 20 },
};

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
}

export function AppText({ variant = "body", color = colors.onSurface, style, ...rest }: Props) {
  return <Text {...rest} style={[variants[variant], { color }, style]} />;
}
