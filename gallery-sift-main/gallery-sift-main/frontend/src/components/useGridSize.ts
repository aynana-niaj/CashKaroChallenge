import { useWindowDimensions } from "react-native";

import { space } from "@/src/theme";

/** Tile size for an N-column grid with screen padding and gaps. */
export function useGridSize(columns: number, gap: number = space.sm, padding: number = space.lg) {
  const { width } = useWindowDimensions();
  return Math.floor((Math.min(width, 600) - padding * 2 - gap * (columns - 1)) / columns);
}
