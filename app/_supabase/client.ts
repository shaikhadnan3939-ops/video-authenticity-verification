import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

const SUPABASE_URL = "https://cdgyyoriawgjetjlhqhz.supabase.co";

const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNkZ3l5b3JpYXdnamV0amxocWh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkwMTIwNzEsImV4cCI6MjA4NDU4ODA3MX0.xxX-TiZz7b_2JHOx9wzjrJvvh_XDlDqrx6zlD5JQldg";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: Platform.OS === "web",
    },
  }
);
