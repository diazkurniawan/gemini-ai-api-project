const express = require("express");
const dotenv = require("dotenv");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");

dotenv.config();
const app = express();
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "models/gemini-2.0-flash" });

const upload = multer({ dest: "uploads/" });

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Gemini API Server Running at http://localhost:${PORT}`);
});

// ----- Generate Text
app.post("/generate-text", async (req, res) => {
  const { prompt } = req.body;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----- Generate Image
const imageToGenerativePart = (filePath) => ({
  inlineData: {
    data: fs.readFileSync(filePath).toString("base64"),
    mimeType: "image/png",
  },
});

app.post("/generate-from-image", upload.single("image"), async (req, res) => {
  const prompt = req.body.prompt || "count the number of pills in the bottle";
  const image = imageToGenerativePart(req.file.path);

  try {
    const result = await model.generateContent([prompt, image]);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(req.file.path);
  }
});

// ----- Generate Document
app.post(
  "/generate-from-document",
  upload.single("document"),
  async (req, res) => {
    const filePath = req.file.path;
    const buffer = fs.readFileSync(filePath);
    const base64Data = buffer.toString("base64");
    const mimeType = req.file.mimetype;

    try {
      const documentPart = {
        inlineData: { data: base64Data, mimeType },
      };
      const result = await model.generateContent([
        "Buatkan Analisa dari Dokumen",
        documentPart,
      ]);
      const response = await result.response;
      res.json({ output: response.text() });
    } catch (error) {
      res.status(500).json({ error: error.message });
    } finally {
      fs.unlinkSync(filePath);
    }
  }
);

// ----- Generate Audio
app.post("/generate-from-audio", upload.single("audio"), async (req, res) => {
  const audioBuffer = fs.readFileSync(req.file.path);
  const base64audio = audioBuffer.toString("base64");
  const audioPart = {
    inlineData: {
      data: base64audio,
      mimeType: req.file.mimetype,
    },
  };

  try {
    const result = await model.generateContent([
      "Transkripsi audio dengan Bahasa Indonesia dan jawab dengan format hasil_transkripsi:hasil transkripsi. filename: nama file input audio, ringkasan: Ringkasan singkat percakapan, keluhan: Jika ada keluhan pasien, tuliskan, jika tidak ada tulis Tidak ada keluhan., jenis_keluhan: Keluhan Kesehatan, Keluhan Fasilitas Kesehatan, Keluhan Tenaga Kesehatan dan jika tidak ada keluhan beri tanda -. pasien_puas: jawab puas/tidak puas hanya ketika call center menanyakan tentang kepuasan pasien terhadap petugas lapangan yang telah datang ke rumah pasien, kepuasan terhadap fasilitas kesehatan, kepuasan terhadap tenaga kesehatan. Analisis tingkat kepuasan dari pasien yang dibahas dalam percakapan tersebut dan jawab apakah pasien puas/tidak puas. Jika tidak ada pertanyaan tentang kepuasan, tulis -. jenis_kepuasan: Penilaian Petugas Lapangan, Penilaian Fasilitas Kesehatan dan jika tidak ada membahas kepuasan beri tanda -, pesan_follow_up: Pesan follow-up yang sopan, ramah, dan efektif kepada pasien sesuai dengan percakapannya.",
      audioPart,
    ]);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(req.file.path);
  }
});
