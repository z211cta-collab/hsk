
import React, { useState, useRef, useCallback } from 'react';
import { generateVoiceoverScript, generateAudio } from './services/geminiService';
import { AppStatus } from './types';

const App: React.FC = () => {
  const [vocabInput, setVocabInput] = useState('');
  const [generatedScript, setGeneratedScript] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const handleGenerateScript = async () => {
    if (!vocabInput.trim()) {
      setError('Vui lòng nhập danh sách từ vựng.');
      return;
    }
    
    setError(null);
    setStatus(AppStatus.GENERATING_SCRIPT);
    try {
      const script = await generateVoiceoverScript(vocabInput);
      setGeneratedScript(script);
      setStatus(AppStatus.IDLE);
    } catch (err) {
      console.error(err);
      setError('Đã xảy ra lỗi khi tạo kịch bản.');
      setStatus(AppStatus.ERROR);
    }
  };

  const handlePlayAudio = async () => {
    if (!generatedScript) return;
    
    setError(null);
    setStatus(AppStatus.GENERATING_AUDIO);
    
    try {
      await generateAudio(generatedScript, (buffer) => {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        
        const ctx = audioContextRef.current;
        if (sourceNodeRef.current) {
          sourceNodeRef.current.stop();
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = () => {
          setStatus(AppStatus.IDLE);
        };
        
        source.start(0);
        sourceNodeRef.current = source;
        setStatus(AppStatus.PLAYING);
      });
    } catch (err) {
      console.error(err);
      setError('Đã xảy ra lỗi khi tạo âm thanh.');
      setStatus(AppStatus.ERROR);
    }
  };

  const handleStopAudio = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
    }
    setStatus(AppStatus.IDLE);
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(generatedScript);
    alert('Đã sao chép kịch bản vào bộ nhớ tạm!');
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center">
      <header className="w-full max-w-4xl mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">HSK 1-2 Voiceover Creator</h1>
        <p className="text-slate-600">Chuyên gia biên soạn voice over song ngữ Trung - Việt cho người mới bắt đầu.</p>
      </header>

      <main className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Panel: Input */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700">Danh sách từ vựng</label>
            <textarea
              className="w-full h-64 p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none text-slate-700"
              placeholder="Ví dụ:&#10;苹果&#10;书&#10;好"
              value={vocabInput}
              onChange={(e) => setVocabInput(e.target.value)}
            />
          </div>
          
          <button
            onClick={handleGenerateScript}
            disabled={status === AppStatus.GENERATING_SCRIPT || status === AppStatus.GENERATING_AUDIO || status === AppStatus.PLAYING}
            className={`w-full py-4 px-6 rounded-xl font-bold text-white transition-all shadow-lg active:scale-95 ${
              status === AppStatus.GENERATING_SCRIPT ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {status === AppStatus.GENERATING_SCRIPT ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Đang tạo kịch bản...
              </span>
            ) : 'Tạo Kịch Bản Voice Over'}
          </button>
        </section>

        {/* Right Panel: Output */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-4 relative">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-slate-700">Kịch bản Voice Over</label>
            {generatedScript && (
              <button 
                onClick={handleCopyToClipboard}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                Sao chép
              </button>
            )}
          </div>
          
          <div className="flex-1 min-h-[16rem] bg-slate-50 p-4 rounded-xl border border-slate-100 text-slate-800 whitespace-pre-line font-medium leading-relaxed max-h-[20rem] overflow-y-auto italic">
            {generatedScript || <span className="text-slate-400 font-normal italic">Kịch bản sẽ xuất hiện tại đây...</span>}
          </div>

          <div className="flex flex-col gap-3 mt-auto">
            {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handlePlayAudio}
                disabled={!generatedScript || status === AppStatus.GENERATING_AUDIO || status === AppStatus.PLAYING}
                className={`flex-1 py-4 px-6 rounded-xl font-bold text-white transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 ${
                  !generatedScript || status === AppStatus.GENERATING_AUDIO || status === AppStatus.PLAYING 
                    ? 'bg-emerald-300 cursor-not-allowed' 
                    : 'bg-emerald-500 hover:bg-emerald-600'
                }`}
              >
                {status === AppStatus.GENERATING_AUDIO ? (
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                  </svg>
                )}
                {status === AppStatus.GENERATING_AUDIO ? 'Đang tải...' : 'Phát Âm Thanh'}
              </button>

              <button
                onClick={handleStopAudio}
                disabled={status !== AppStatus.PLAYING}
                className={`flex-1 py-4 px-6 rounded-xl font-bold text-white transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 ${
                  status !== AppStatus.PLAYING ? 'bg-rose-300 cursor-not-allowed' : 'bg-rose-500 hover:bg-rose-600'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                </svg>
                Dừng
              </button>
            </div>
            
            {status === AppStatus.PLAYING && (
              <div className="flex items-center gap-3 bg-blue-50 p-3 rounded-lg border border-blue-100">
                <div className="flex space-x-1">
                  <div className="w-1 bg-blue-500 h-4 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1 bg-blue-500 h-4 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-1 bg-blue-500 h-4 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-xs font-semibold text-blue-700">Đang phát audio...</span>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="mt-auto pt-12 pb-6 text-slate-400 text-sm">
        © 2024 HSK Voiceover Master. Sử dụng công nghệ Gemini AI.
      </footer>
    </div>
  );
};

export default App;
