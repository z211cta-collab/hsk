
import { GoogleGenAI, Modality } from "@google/genai";
import { decode, decodeAudioData } from "../utils/audioUtils";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateVoiceoverScript = async (vocabList: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Bạn là chuyên gia biên soạn voice over song ngữ Trung – Việt cho người mới học (HSK 1–2).
      Dựa trên danh sách từ vựng sau: ${vocabList}
      
      Với MỖI TỪ:
      1. Tạo 1 câu tiếng Trung tự nhiên, đúng trình độ HSK 1–2.
      2. Lặp lại câu tiếng Trung đó 2 lần liên tiếp trên cùng một dòng.
      3. Viết câu tiếng Việt tương ứng ở dòng tiếp theo.
      
      YÊU CẦU ĐẶC BIỆT:
      - GHÉP TẤT CẢ thành MỘT ĐOẠN văn bản duy nhất.
      - Giữa mỗi từ có 1 dòng trắng ngắt nhịp.
      - Không pinyin, không đánh số, không tiêu đề.
      - Chỉ trả về nội dung text voiceover theo định dạng:
      
      Câu Trung Quốc. Câu Trung Quốc.
      Câu tiếng Việt.
      
      (dòng trống)
      ...`,
  });

  return response.text?.trim() || "";
};

export const generateAudio = async (text: string, onAudioReady: (buffer: AudioBuffer) => void) => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Read this bilingual script naturally: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Audio) {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioData = decode(base64Audio);
    const buffer = await decodeAudioData(audioData, audioCtx, 24000, 1);
    onAudioReady(buffer);
  }
};
