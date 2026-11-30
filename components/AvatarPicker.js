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

const AVATAR_KEY_PREFIX = "@pennywise/avatarUri";
const DEFAULT_SIZE = 120;
const AVATAR_DIR = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}avatar/` : null;

// Generate user-specific avatar key
function getAvatarKey(userId) {
  if (!userId) {
    return `${AVATAR_KEY_PREFIX}/guest`;
  }
  return `${AVATAR_KEY_PREFIX}/${userId}`;
}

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
  userId = null, // NEW: user ID to isolate avatars per user
}) {
  const [avatarUri, setAvatarUri] = useState(null);
  const lastStoredUriRef = useRef(null);
  const userIdRef = useRef(userId);

  // Update userIdRef when userId changes (e.g., on login/logout)
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  // Load avatar for the current user
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const avatarKey = getAvatarKey(userId);
        const savedUri = await AsyncStorage.getItem(avatarKey);
        if (!mounted || !savedUri) {
          setAvatarUri(null);
          lastStoredUriRef.current = null;
          return;
        }
        const info = await FileSystem.getInfoAsync(savedUri);
        if (info.exists) {
          lastStoredUriRef.current = savedUri;
          setAvatarUri(savedUri);
        } else {
          // File no longer exists, clean up AsyncStorage
          await AsyncStorage.removeItem(avatarKey);
          setAvatarUri(null);
          lastStoredUriRef.current = null;
        }
      } catch (error) {
        if (__DEV__) {
          console.warn("[Avatar] failed loading saved uri", error);
        }
        setAvatarUri(null);
        lastStoredUriRef.current = null;
      }
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);

  const persistAvatar = useCallback(
    async (sourceUri) => {
      if (!sourceUri) {
        return;
      }
      const currentUserId = userIdRef.current;
      const avatarKey = getAvatarKey(currentUserId);

      let finalUri = sourceUri;
      try {
        if (AVATAR_DIR) {
          await ensureAvatarDirectory();
          // Include userId in filename for better isolation
          const userPrefix = currentUserId ? currentUserId.substring(0, 8) : "guest";
          const nextUri = `${AVATAR_DIR}${userPrefix}-${Date.now()}-avatar.jpg`;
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
        await AsyncStorage.setItem(avatarKey, finalUri);
      } catch (error) {
        if (__DEV__) {
          console.warn("[Avatar] failed persisting uri", error);
        }
      }

      if (previousUri && previousUri !== finalUri) {
        await deleteFileIfExists(previousUri);
      }

      onChange?.(finalUri);
      Alert.alert("Success", "Profile photo saved locally on your device.");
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
        mediaTypes: ['images'],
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
      console.log("[Avatar] opening document picker for file selection");
      const result = await DocumentPicker.getDocumentAsync({
        type: "image/*",
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      const uri = result.assets?.[0]?.uri;
      if (!uri) {
        Alert.alert("Selection error", "Could not read the selected file.");
        return;
      }

      await persistAvatar(uri);
    } catch (error) {
      Alert.alert("File picker error", "Unable to open the file picker.");
      if (__DEV__) {
        console.warn("[Avatar] file picker error", error);
      }
    }
  }, [persistAvatar]);

  const removePhoto = useCallback(async () => {
    const currentUserId = userIdRef.current;
    const avatarKey = getAvatarKey(currentUserId);
    const previousUri = lastStoredUriRef.current;
    lastStoredUriRef.current = null;
    setAvatarUri(null);
    onChange?.(null);
    try {
      await AsyncStorage.removeItem(avatarKey);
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
        handleIosSheet(
          ["Choose from Photos", "Choose from Files", "Remove profile picture", "Cancel"],
          3,
          2,
          [pickFromPhotos, pickFromFiles, removePhoto]
        );
      } else {
        Alert.alert("Upload profile photo", "Choose a photo or press back to cancel", [
          { text: "Cancel", style: "cancel" },
          { text: "Choose from Photos", onPress: pickFromPhotos },
          { text: "Choose from Files", onPress: pickFromFiles },
          { text: "Remove profile picture", style: "destructive", onPress: removePhoto },
        ]);
      }
      return;
    }

    if (Platform.OS === "ios") {
      handleIosSheet(
        ["Change photo", "Choose from files", "Remove photo", "Cancel"],
        3,
        2,
        [pickFromPhotos, pickFromFiles, removePhoto]
      );
    } else {
      Alert.alert("Profile photo options", "Choose an action or press back to cancel", [
        { text: "Cancel", style: "cancel" },
        { text: "Change photo", onPress: pickFromPhotos },
        { text: "Choose from files", onPress: pickFromFiles },
        { text: "Remove photo", style: "destructive", onPress: removePhoto },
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
