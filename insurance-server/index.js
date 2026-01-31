import { createClient } from "@supabase/supabase-js";
import { exec } from "child_process";
import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";

dotenv.config();

const app = express();
const PORT = 3000;

/* -------- Serve demo web page -------- */
app.use(express.static("public"));

/* -------- Supabase -------- */
const supabase = createClient(
  "https://cdgyyoriawgjetjlhqhz.supabase.co",
  process.env.SUPABASE_KEY
);

/* -------- Paths -------- */
const uploadsDir = "uploads";
const chunksDir = "chunks";
const ffmpegPath = path.join(
  process.cwd(),
  "ffmpeg",
  "ffmpeg-2026-01-26-git-fe0813d6e2-full_build",
  "bin",
  "ffmpeg.exe"
);

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(chunksDir)) fs.mkdirSync(chunksDir);

/* -------- Multer -------- */
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) =>
      cb(null, Date.now() + "-" + file.originalname),
  }),
});

/* -------- Helper -------- */
function hashFile(filePath) {
  const data = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(data).digest("hex");
}

/* -------- FINAL VALIDATION -------- */
app.post("/validate-video", upload.single("video"), async (req, res) => {
  const sessionId = req.body.session_id;

  const { data: originals } = await supabase
    .from("video_chunk_hashes")
    .select("chunk_hash")
    .eq("session_id", sessionId);

  const originalHashes = new Set(originals.map(o => o.chunk_hash));

  const validationDir = path.join(chunksDir, `validation_${Date.now()}`);
  fs.mkdirSync(validationDir, { recursive: true });

  const cmd = `"${ffmpegPath}" -i "${req.file.path}" -c copy -map 0 -segment_time 3 -f segment "${validationDir}/chunk_%03d.mp4"`;

  exec(cmd, () => {
    let matched = 0;
    const files = fs.readdirSync(validationDir);

    for (const f of files) {
      const hash = hashFile(path.join(validationDir, f));
      if (originalHashes.has(hash)) matched++;
    }

    const matchPercentage = (matched / originalHashes.size) * 100;

    res.json({
      verdict: matchPercentage >= 80 ? "ORIGINAL" : "FABRICATED",
      match_percentage: Number(matchPercentage.toFixed(2)),
    });
  });
});

app.listen(PORT, () =>
  console.log(`Demo running at http://localhost:${PORT}`)
);
