import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Image,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
  Text,
  ActionSheetIOS,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Ionicons } from "@expo/vector-icons";

const AVATAR_KEY = "@pennywise/avatarUri";
const DEFAULT_SIZE = 120;
const AVATAR_DIR = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}avatar/` : null;

async function ensureAvatarDirectory() {
  if (!AVATAR_DIR) {
    return;
  }
  try {
    const dirInfo = await FileSystem.getInfoAsync(AVATAR_DIR);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(AVATAR_DIR, { intermediates: true });
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Avatar] unable to ensure avatar directory", error);
    }
  }
}

async function deleteFileIfExists(uri) {
  if (!uri) {
    return;
  }
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Avatar] failed to delete file", error);
    }
  }
}

// async function uploadToServer(uri) {
//   // TODO: Integrate Firebase Storage + Firestore upload here once backend is ready.
//   // Steps outline:
//   // 1) Convert the file at `uri` into a blob.
//   // 2) Upload blob to Firebase Storage under `users/${userId}/avatar.jpg`.
//   // 3) Retrieve the download URL and persist it to Firestore on the user profile document.
//   // 4) Handle errors, retries, and clean-up of temporary files.
// }

export default function AvatarPicker({
  size = DEFAULT_SIZE,
  disabled = false,
  disabledMessage = "Create an account to upload a profile photo.",
  placeholderInitial = "?",
  backgroundColor = "#E5E7EB",
  badgeColor = "#111827",
  iconColor = "#FFFFFF",
  onChange,
}) {
  const [avatarUri, setAvatarUri] = useState(null);
  const lastStoredUriRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const savedUri = await AsyncStorage.getItem(AVATAR_KEY);
        if (!mounted || !savedUri) {
          return;
        }
        const info = await FileSystem.getInfoAsync(savedUri);
        if (info.exists) {
          lastStoredUriRef.current = savedUri;
          setAvatarUri(savedUri);
        } else {
          await AsyncStorage.removeItem(AVATAR_KEY);
        }
      } catch (error) {
        if (__DEV__) {
          console.warn("[Avatar] failed loading saved uri", error);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistAvatar = useCallback(
    async (sourceUri) => {
      if (!sourceUri) {
        return;
      }
      let finalUri = sourceUri;
      try {
        if (AVATAR_DIR) {
          await ensureAvatarDirectory();
          const nextUri = `${AVATAR_DIR}${Date.now()}-avatar.jpg`;
          try {
            await FileSystem.copyAsync({ from: sourceUri, to: nextUri });
            finalUri = nextUri;
          } catch (copyError) {
            if (__DEV__) {
              console.warn("[Avatar] copyAsync failed, falling back to original uri", copyError);
            }
            finalUri = sourceUri;
          }
        }
      } catch (error) {
        if (__DEV__) {
          console.warn("[Avatar] error preparing avatar directory", error);
        }
        finalUri = sourceUri;
      }

      const previousUri = lastStoredUriRef.current;
      lastStoredUriRef.current = finalUri;
      setAvatarUri(finalUri);

      try {
        await AsyncStorage.setItem(AVATAR_KEY, finalUri);
      } catch (error) {
        if (__DEV__) {
          console.warn("[Avatar] failed persisting uri", error);
        }
      }

      if (previousUri && previousUri !== finalUri) {
        await deleteFileIfExists(previousUri);
      }

      onChange?.(finalUri);
      Alert.alert("Profile photo saved locally. Not uploaded to server yet.");
    },
    [onChange]
  );

  const pickFromPhotos = useCallback(async () => {
    try {
      let permission = await ImagePicker.getMediaLibraryPermissionsAsync();
      if (!permission?.granted) {
        permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }
      if (!permission?.granted) {
        console.warn("[Avatar] permission denied for Photos");
        Alert.alert(
          "Photos permission required",
          "Enable Photos access in Settings to update your profile picture."
        );
        return;
      }
      console.log("[Avatar] opening PHOTO LIBRARY (expo-image-picker)");
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });
      if (result.canceled) {
        return;
      }
      const uri = result.assets?.[0]?.uri;
      if (!uri) {
        Alert.alert("Selection error", "Could not read the selected image.");
        return;
      }
      await persistAvatar(uri);
    } catch (error) {
      Alert.alert("Photo picker error", "Unable to open the photo library.");
      if (__DEV__) {
        console.warn("[Avatar] launchImageLibraryAsync error", error);
      }
    }
  }, [persistAvatar]);

  const pickFromFiles = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "image/*",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || result.type === "cancel") {
        return;
      }
      const uri = result.assets?.[0]?.uri ?? result.uri;
      if (!uri) {
        Alert.alert("Selection error", "Could not read the selected image.");
        return;
      }
      await persistAvatar(uri);
    } catch (error) {
      Alert.alert("File picker error", "Unable to open the file picker.");
      if (__DEV__) {
        console.warn("[Avatar] document picker error", error);
      }
    }
  }, [persistAvatar]);

  const removePhoto = useCallback(async () => {
    const previousUri = lastStoredUriRef.current;
    lastStoredUriRef.current = null;
    setAvatarUri(null);
    onChange?.(null);
    try {
      await AsyncStorage.removeItem(AVATAR_KEY);
    } catch (error) {
      if (__DEV__) {
        console.warn("[Avatar] failed clearing stored uri", error);
      }
    }
    if (previousUri) {
      await deleteFileIfExists(previousUri);
    }
    Alert.alert("Removed", "Your profile photo was removed from this device.");
  }, [onChange]);

  const showOptions = useCallback(() => {
    if (disabled) {
      Alert.alert("Profile photo", disabledMessage);
      return;
    }

    const handleIosSheet = (options, cancelButtonIndex, destructiveButtonIndex, handlers) => {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex,
          destructiveButtonIndex,
        },
        (selectedIndex) => {
          const handler = handlers[selectedIndex];
          handler?.();
        }
      );
    };

    if (!avatarUri) {
      if (Platform.OS === "ios") {
        handleIosSheet(["Choose from Photos", "Cancel"], 1, undefined, [pickFromPhotos]);
      } else {
        Alert.alert("Profile photo", undefined, [
          { text: "Choose from Photos", onPress: pickFromPhotos },
          { text: "Cancel", style: "cancel" },
        ]);
      }
      return;
    }

    if (Platform.OS === "ios") {
      handleIosSheet(
        ["Upload new photo", "Upload from files", "Remove profile photo", "Cancel"],
        3,
        2,
        [pickFromPhotos, pickFromFiles, removePhoto]
      );
    } else {
      Alert.alert("Profile photo", undefined, [
        { text: "Upload new photo", onPress: pickFromPhotos },
        { text: "Upload from files", onPress: pickFromFiles },
        { text: "Remove profile photo", style: "destructive", onPress: removePhoto },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  }, [avatarUri, disabled, disabledMessage, pickFromFiles, pickFromPhotos, removePhoto]);

  const containerStyle = useMemo(
    () => [
      styles.avatar,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor,
      },
    ],
    [backgroundColor, size]
  );

  const buttonStyle = useMemo(
    () => [
      styles.camBtn,
      {
        right: Math.max(6, size * 0.08),
        bottom: Math.max(6, size * 0.08),
        backgroundColor: badgeColor,
      },
    ],
    [badgeColor, size]
  );

  const placeholderLetter = placeholderInitial?.slice?.(0, 1)?.toUpperCase?.() || "?";

  return (
    <View style={styles.wrap}>
      <View style={containerStyle}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.img} />
        ) : (
          <View style={styles.placeholderWrap}>
            <Text style={styles.placeholderText}>{placeholderLetter}</Text>
          </View>
        )}
        <Pressable
          onPress={showOptions}
          style={buttonStyle}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
        >
          <Ionicons name="camera" size={20} color={iconColor} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  img: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  placeholderWrap: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontSize: 40,
    fontWeight: "700",
    color: "#6B7280",
  },
  camBtn: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.92,
  },
});
