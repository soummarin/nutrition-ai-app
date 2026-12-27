// Picks one meal photo and shrinks it for the analysis request (the backend takes under 1 MB).
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

type Picker = typeof import("expo-image-picker");
type Manipulator = typeof import("expo-image-manipulator");

// Both packages have native code: an app shell built before they were added has neither module.
const present =
  Platform.OS === "web" ||
  (requireOptionalNativeModule("ExponentImagePicker") != null &&
    requireOptionalNativeModule("ExpoImageManipulator") != null);
const picker: Picker | null = present ? (require("expo-image-picker") as Picker) : null;
const manipulator: Manipulator | null = present ? (require("expo-image-manipulator") as Manipulator) : null;

export const photoAvailable = picker !== null && manipulator !== null;

export type PickedPhoto = { base64: string; mimeType: "image/jpeg" };

/** Returns the photo, "denied" when the camera permission was refused, or null when the person backed out. */
export async function pickPhoto(source: "camera" | "library"): Promise<PickedPhoto | "denied" | null> {
  if (!picker || !manipulator) return null;
  if (source === "camera" && Platform.OS !== "web") {
    const permission = await picker.requestCameraPermissionsAsync();
    if (!permission.granted) return "denied";
  }
  const options = { mediaTypes: ["images" as const], quality: 0.8 };
  const result =
    source === "camera" ? await picker.launchCameraAsync(options) : await picker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const small = await manipulator.manipulateAsync(asset.uri, [{ resize: { width: 1024 } }], {
    compress: 0.6,
    format: manipulator.SaveFormat.JPEG,
    base64: true,
  });
  return small.base64 ? { base64: small.base64, mimeType: "image/jpeg" } : null;
}
