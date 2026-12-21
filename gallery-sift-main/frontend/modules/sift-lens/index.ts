import { requireOptionalNativeModule } from "expo-modules-core";

type SiftLens = { searchImage: (contentUri: string) => boolean };

/** Null in Expo Go, on web and on iOS. */
export const SiftLensModule = requireOptionalNativeModule<SiftLens>("SiftLens");
