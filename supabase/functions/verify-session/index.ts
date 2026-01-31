import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from "uuid";

/* =========================
   SUPABASE CLIENT
   ========================= */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function RecordScreen() {
  const cameraRef = useRef<CameraView | null>(null);

  const [cameraPermission, requestCameraPermission] =
    useCameraPermissions();
  const [mediaPermission, requestMediaPermission] =
    MediaLibrary.usePermissions();

  const [isRecording, setIsRecording] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!cameraPermission?.granted) requestCameraPermission();
    if (!mediaPermission?.granted) requestMediaPermission();
  }, []);

  /* =========================
     START RECORDING
     ========================= */
  const startRecording = async () => {
    if (!cameraRef.current) return;

    const newSessionId = uuidv4();
    setSessionId(newSessionId);
    setIsRecording(true);

    try {
      const video = await cameraRef.current.recordAsync();
      setIsRecording(false);

      if (!video?.uri) return;

      console.log("Recorded:", video.uri);

      /* ✅ SAVE TO PHONE GALLERY */
      const asset = await MediaLibrary.createAssetAsync(video.uri);
      await MediaLibrary.createAlbumAsync("VideoVerification", asset, false);

      console.log("Saved to Gallery");

      /* Upload same video to Supabase */
      await uploadToSupabase(video.uri, newSessionId);
    } catch (err) {
      console.error("Recording error:", err);
      setIsRecording(false);
    }
  };

  /* =========================
     STOP RECORDING
     ========================= */
  const stopRecording = async () => {
    if (!cameraRef.current) return;
    await cameraRef.current.stopRecording();
  };

  /* =========================
     UPLOAD TO SUPABASE
     ========================= */
  const uploadToSupabase = async (fileUri: string, sessionId: string) => {
    try {
      const base64 = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const path = `videos/${sessionId}.mp4`;

      const { error } = await supabase.storage
        .from("videos")
        .upload(path, Buffer.from(base64, "base64"), {
          contentType: "video/mp4",
          upsert: true,
        });

      if (error) {
        console.error("Supabase error:", error);
        return;
      }

      console.log("Uploaded to Supabase:", path);
    } catch (err) {
      console.error("Upload failed:", err);
    }
  };

  /* =========================
     UI
     ========================= */
  if (!cameraPermission?.granted || !mediaPermission?.granted) {
    return (
      <View style={styles.center}>
        <Text>Permissions required</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} />

      <View style={styles.controls}>
        <Text style={styles.status}>
          Status: {isRecording ? "RECORDING" : "STOPPED"}
        </Text>

        <TouchableOpacity
          onPress={isRecording ? stopRecording : startRecording}
          style={[
            styles.recordButton,
            { backgroundColor: isRecording ? "#e53935" : "#43a047" },
          ]}
        >
          <Text style={styles.buttonText}>
            {isRecording ? "STOP" : "RECORD"}
          </Text>
        </TouchableOpacity>

        {sessionId && (
          <Text style={styles.session}>Session ID: {sessionId}</Text>
        )}
      </View>
    </View>
  );
}

/* =========================
   STYLES
   ========================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },
  controls: { padding: 16, alignItems: "center" },
  recordButton: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 30,
    marginTop: 10,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  status: { color: "#fff" },
  session: { color: "#aaa", fontSize: 12, marginTop: 6 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
