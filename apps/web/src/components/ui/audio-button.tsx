import { ActionIcon, Box } from '@mantine/core';
import { Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import message from '@/components/ui/message';

/**
 * Web Speech API 的类型补充：lib.dom 没有语音识别接口，这里只声明本组件用到的成员。
 * 标准 SpeechRecognition 与浏览器前缀 webkitSpeechRecognition 都映射到同一构造器。
 */
interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const WAVEFORM_BARS = 6;
const WAVEFORM_COLOR = '#3ba05c';

/**
 * 录音时的实时波形：从麦克风取流，用 AnalyserNode 的频域数据画几根居中的柱子。
 * 组件随录音状态挂载/卸载，卸载时停止动画并释放麦克风。
 */
function VoiceVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const frameRef = useRef(0);

  useEffect(() => {
    let disposed = false;

    function draw() {
      const canvas = canvasRef.current;
      const analyser = analyserRef.current;
      if (!canvas || !analyser) return;
      const context = canvas.getContext('2d');
      if (!context) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      context.clearRect(0, 0, width, height);

      // 只看低频段（人声主要区间），把频域数据均分成几根柱子的平均值。
      const usable = Math.floor(data.length * 0.7);
      const bucket = Math.max(1, Math.floor(usable / WAVEFORM_BARS));
      // 柱宽与间隙相等，避免柱子挤成一块、看起来过粗。
      const slot = width / (WAVEFORM_BARS * 2 - 1);
      const barWidth = Math.max(1, slot);

      context.fillStyle = WAVEFORM_COLOR;
      for (let i = 0; i < WAVEFORM_BARS; i += 1) {
        const start = i * bucket;
        const end = i === WAVEFORM_BARS - 1 ? usable : start + bucket;
        let sum = 0;
        for (let j = start; j < end; j += 1) sum += data[j] ?? 0;
        const barHeight = Math.max(1, (sum / (end - start) / 255) * (height / 2));
        const x = i * (slot * 2);
        context.fillRect(x, height / 2 - barHeight, barWidth, barHeight * 2);
      }

      frameRef.current = requestAnimationFrame(draw);
    }

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const audioContext = new AudioContext();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        audioContext.createMediaStreamSource(stream).connect(analyser);

        streamRef.current = stream;
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
        draw();
      } catch {
        // 麦克风不可用时静默降级：保留录音状态与脉冲环，只是不画波形。
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      void audioContextRef.current?.close();
      streamRef.current = null;
      audioContextRef.current = null;
      analyserRef.current = null;
    };
  }, []);

  return <canvas ref={canvasRef} className="block h-full w-full" />;
}

function createRecognition(): SpeechRecognitionLike | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Recognition = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!Recognition) return null;

  const recognition = new Recognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = 'zh-CN';
  return recognition;
}

function speechErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return '麦克风权限被拒绝';
    case 'audio-capture':
      return '未检测到麦克风';
    case 'network':
      return '语音识别网络错误，请重试';
    default:
      return '语音识别失败，请重试';
  }
}

interface AudioButtonProps {
  /** 每识别出一句完整的话时触发，参数为去除首尾空白后的文本 */
  onResult: (text: string) => void;
  disabled?: boolean;
}

export function AudioButton({ onResult, disabled }: AudioButtonProps) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // 识别回调长期存活，始终转发最新的 onResult，避免持有过期闭包。
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  });

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
    },
    [],
  );

  const start = () => {
    if (recognitionRef.current) return;
    const recognition = createRecognition();
    if (!recognition) {
      message.error('当前浏览器不支持语音识别');
      return;
    }

    recognition.onresult = (event) => {
      let text = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (!result?.isFinal) continue;
        const alternative = result[0];
        if (alternative) text += alternative.transcript;
      }
      const trimmed = text.trim();
      if (trimmed) onResultRef.current(trimmed);
    };
    recognition.onerror = (event) => {
      message.error(speechErrorMessage(event.error));
      setListening(false);
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const stop = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  return (
    <Box style={{ position: 'relative', display: 'inline-flex' }}>
      {listening && (
        <Box
          className="animate-ping"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '2px solid #3ba05c',
            opacity: 0.75,
            pointerEvents: 'none',
          }}
        />
      )}
      <ActionIcon
        type="button"
        size="md"
        radius="lg"
        variant={listening ? 'light' : 'subtle'}
        color={listening ? 'green' : 'gray'}
        disabled={disabled}
        onClick={listening ? stop : start}
      >
        {listening ? <VoiceVisualizer /> : <Mic size={15} />}
      </ActionIcon>
    </Box>
  );
}
