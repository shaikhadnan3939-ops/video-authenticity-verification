import { CameraView, useCameraPermissions } from "expo-camera";
import * as Crypto from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { supabase } from "../_supabase/client";

export default function TabHomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [isRecording, setIsRecording] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);

  // session & chunk refs
  const sessionIdRef = useRef<string>("");
  const sessionStartRef = useRef<number>(0);
  const chunkIndexRef = useRef<number>(1);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // permissions
  useEffect(() => {
    if (!permission) requestPermission();
  }, [permission]);

  // rotate session every 1 hour
  const rotateSessionIfNeeded = async () => {
    const ONE_HOUR = 60 * 60 * 1000;

    if (Date.now() - sessionStartRef.current >= ONE_HOUR) {
      await supabase
        .from("video_sessions")
        .update({ ended_at: new Date().toISOString() })
        .eq("session_id", sessionIdRef.current);

      sessionIdRef.current = Crypto.randomUUID();
      sessionStartRef.current = Date.now();
      chunkIndexRef.current = 1;

      await supabase.from("video_sessions").insert({
        session_id: sessionIdRef.current,
        started_at: new Date().toISOString(),
      });
    }
  };

  // start logical recording
  const startRecording = async () => {
    sessionIdRef.current = Crypto.randomUUID();
    sessionStartRef.current = Date.now();
    chunkIndexRef.current = 1;
    setChunkCount(0);
    setIsRecording(true);

    await supabase.from("video_sessions").insert({
      session_id: sessionIdRef.current,
      started_at: new Date().toISOString(),
    });

    timerRef.current = setInterval(async () => {
      await rotateSessionIfNeeded();

      await supabase.from("video_chunks").insert({
        session_id: sessionIdRef.current,
        chunk_index: chunkIndexRef.current,
        duration_sec: 3,
      });

      chunkIndexRef.current += 1;
      setChunkCount(prev => prev + 1);
    }, 3000);
  };

  // stop logical recording
  const stopRecording = async () => {
    setIsRecording(false);

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    await supabase
      .from("video_sessions")
      .update({ ended_at: new Date().toISOString() })
      .eq("session_id", sessionIdRef.current);
  };

  if (!permission) return <Text>Requesting permissions…</Text>;
  if (!permission.granted) return <Text>No camera access</Text>;

  return (
    <View style={styles.container}>
      {/* Camera preview ONLY */}
      <CameraView style={styles.camera} facing="back" />

      <View style={styles.infoPanel}>
        <Text style={styles.infoText}>
          Session: {sessionIdRef.current.slice(0, 8)}
        </Text>
        <Text style={styles.infoText}>
          Chunks sent: {chunkCount}
        </Text>
        <Text style={styles.infoText}>
          Status: {isRecording ? "RECORDING" : "STOPPED"}
        </Text>
      </View>

      <View style={styles.buttonWrapper}>
        <TouchableOpacity
          onPress={isRecording ? stopRecording : startRecording}
          style={[
            styles.recordButton,
            { backgroundColor: isRecording ? "#e53935" : "#43a047" },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  camera: { flex: 1 },
  infoPanel: {
    position: "absolute",
    top: 40,
    left: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 10,
    borderRadius: 8,
  },
  infoText: { color: "white", fontSize: 13 },
  buttonWrapper: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
  },
  recordButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: "white",
  },
});
