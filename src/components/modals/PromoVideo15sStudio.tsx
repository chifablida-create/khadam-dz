import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  Download,
  Copy,
  Check,
  Video,
  Clock,
  FileText,
  Volume2,
  Mic,
  Loader2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Share2
} from 'lucide-react';
import promoCraftsmenImg from '../../assets/images/khadam_promo_craftsmen_1794475633889.jpg';
import promoAadlImg from '../../assets/images/khadam_promo_aadl_1794475635823.jpg';
import promoAppImg from '../../assets/images/khadam_promo_app_1794475637843.jpg';

type SceneRenderType =
  | 'hook_problem'
  | 'app_feed_scroll'
  | 'request_detail_circle'
  | 'add_request_form'
  | 'craftsman_profile'
  | 'all_crafts_outro'
  | 'photo_card';

interface VideoScene {
  id: string;
  timeRange: string;
  startSec: number;
  endSec: number;
  label: string;
  shotDirection: string;
  spokenLine: string;
  bgImage: string;
  accentColor: string;
  renderType: SceneRenderType;
  highlightWords?: string[];
}

interface DarijaScriptPreset {
  id: string;
  title: string;
  subtitle: string;
  totalSeconds: number;
  isFlagship58s?: boolean;
  scenes: VideoScene[];
}

interface GeneratedAudioClip {
  id: string;
  audioBase64: string;
  mimeType: string;
  durationSec: number;
}

const VOICE_OPTIONS = [
  { id: 'master_ref', label: '🎙️ صوت الفيديو الأصلي بالدارجة (خدّام ديزاد)' },
  { id: 'Charon', label: 'صوت بديل (توليد آلي)' }
];

const SCRIPT_PRESETS: DarijaScriptPreset[] = [
  {
    id: 'fb_reel_58s_khadam',
    title: 'فيديو إعلاني كامل (57 ثانية · بصوت الفيديو الأصلي لـ Khadam DZ)',
    subtitle: 'الصوت الجزائري الحقيقي (مع استبدال بريكورام بـ خدّام ديزاد) + مشاهد التطبيق بالدارجة',
    totalSeconds: 57.4,
    isFlagship58s: true,
    scenes: [
      {
        id: 'f1',
        timeRange: '00:00 - 00:08',
        startSec: 0,
        endSec: 8.6,
        label: '1. المشكل في الدار (Hook)',
        shotDirection: 'أعطال المنزل (ماشينة لافي، فريغو، روبيني، تريسيتي)',
        spokenLine:
          'آخ كي تفسدلي الماشينة لافي، لاف فيسال، الفريقو ولا الفور، ركايبي يفشلو! كيفاش نلقى ريباراتور في أقرب وقت؟ وكيفاش ننقلها وانا نسكن في إيطاج عالي؟',
        bgImage: promoAadlImg,
        accentColor: '#06b6d4',
        renderType: 'hook_problem',
        highlightWords: ['ماشينة لافي', 'في الدار', 'إيطاج عالي']
      },
      {
        id: 'f2',
        timeRange: '00:08 - 00:18',
        startSec: 8.6,
        endSec: 18.4,
        label: '2. الحل في تطبيق خدّام ديزاد',
        shotDirection: 'تمرير قائمة طلبات الزبائن الحية عبر 58 ولاية في التطبيق',
        spokenLine:
          'بصح شوف الناس اللي تخدم بلابليكاسيون خدّام ديزاد كيفاش راهي تفريها في أقل من 5 دقائق! وما تنقلها ما والو، ريباراتور يجيك حتى للدار يصلّحها!',
        bgImage: promoCraftsmenImg,
        accentColor: '#10b981',
        renderType: 'app_feed_scroll',
        highlightWords: ['خدّام ديزاد', '5 دقائق', 'حتى للدار']
      },
      {
        id: 'f3',
        timeRange: '00:18 - 00:29',
        startSec: 18.4,
        endSec: 29.2,
        label: '3. الدائرة الحمراء وتفاعل الحرفيين',
        shotDirection: 'فتح بطاقة الطلب، دائرة حمراء حول "منذ دقيقتين"، وردود الحرفيين',
        spokenLine:
          'كيما هاد الزبون عندو زوج دقائق ملي حط طالب باش يصلح ماشينة لافي، ديجا عيطولو زوج حرفيين وهاوليك تفاهم مع واحد!',
        bgImage: promoAppImg,
        accentColor: '#ef4444',
        renderType: 'request_detail_circle',
        highlightWords: ['زوج دقائق', 'زوج حرفيين', 'تفاهم مع واحد']
      },
      {
        id: 'f4',
        timeRange: '00:29 - 00:40',
        startSec: 29.2,
        endSec: 40.2,
        label: '4. أضف طلبك + السهم الأزرق',
        shotDirection: 'كتابة الطلب تلقائياً مع الهاتف والبلدية وسهم أزرق على زر النشر',
        spokenLine:
          'إيمالا نتا تاني بلا ما تزيد تكسّر راسك، ابعث طالب تاعك، مثال تكتب نحتاج نصلح ماشينة لافي كوندور 10 كيلو، تزيد رقم الهاتف والبلدية، كليكي أوافق وانشر الطالب!',
        bgImage: promoAadlImg,
        accentColor: '#3b82f6',
        renderType: 'add_request_form',
        highlightWords: ['ماشينة لافي', 'والبلدية', 'وانشر الطالب']
      },
      {
        id: 'f5',
        timeRange: '00:40 - 00:49',
        startSec: 40.2,
        endSec: 48.8,
        label: '5. ملف الحرفي والتقييمات',
        shotDirection: 'عرض بروفايل الحرفي المعتمد، تقييمات 5 نجوم، والأسعار',
        spokenLine:
          'راح يعيطولك لي ريباراتور لقراب ليك ونتا تفاهم مع اللي يوالمك! تقدر تدخل للبروفيل تاعو تلقى كامل آراء الناس اللي خدمو معاه من قبل ولي بري تاوعو.',
        bgImage: promoCraftsmenImg,
        accentColor: '#f59e0b',
        renderType: 'craftsman_profile',
        highlightWords: ['لقراب ليك', 'آراء الناس', 'ولي بري']
      },
      {
        id: 'f6',
        timeRange: '00:49 - 00:57',
        startSec: 48.8,
        endSec: 57.4,
        label: '6. كل الحرف والخاتمة',
        shotDirection: 'استعراض كل الحرف (بلومبي، كهربائي، صباغ، نجار) وشعار Khadam DZ',
        spokenLine:
          'وزيد ماكانش غير لاريباراسيون تاع لإلكتروميناجي، تلقى تاني البلومبي، ليليكتريسيان، الصباغ، النجار وغيرهم!',
        bgImage: promoAppImg,
        accentColor: '#10b981',
        renderType: 'all_crafts_outro',
        highlightWords: ['البلومبي', 'ليليكتريسيان', 'الصباغ']
      }
    ]
  },
  {
    id: 'original_darija',
    title: 'سكريبت قصير 15 ثانية (النسخة الأصلية)',
    subtitle: 'سريع ومباشر للستوري وتيك توك — 3 مشاهد',
    totalSeconds: 15,
    scenes: [
      {
        id: 's1',
        timeRange: 'ثانية 0 - 3',
        startSec: 0,
        endSec: 3,
        label: 'المشكل',
        shotDirection: 'صوّر حنفية تقطر ولا بريزة محروقة',
        spokenLine: 'فسدتلك حاجة في الدار؟ ما تتقلقش...',
        bgImage: promoAadlImg,
        accentColor: '#ef4444',
        renderType: 'photo_card'
      },
      {
        id: 's2',
        timeRange: 'ثانية 3 - 10',
        startSec: 3,
        endSec: 10,
        label: 'الحل',
        shotDirection: 'صوّر حرفي يخدم، يركب ولا يصلح',
        spokenLine: 'ادخل لـ Khadam DZ، اختار الحرفي اللي قريب ليك، وهو يجيك ضرك.',
        bgImage: promoCraftsmenImg,
        accentColor: '#10b981',
        renderType: 'photo_card'
      },
      {
        id: 's3',
        timeRange: 'ثانية 10 - 15',
        startSec: 10,
        endSec: 15,
        label: 'النهاية',
        shotDirection: 'صوّر الحرفي والزبون يضحكو ويسلمو',
        spokenLine: 'سجل ضرك، ساهلة!',
        bgImage: promoAppImg,
        accentColor: '#f59e0b',
        renderType: 'photo_card'
      }
    ]
  },
  {
    id: 'natural_darija_craftsmen',
    title: 'سكريبت 15 ثانية (لجلب الحرفيين)',
    subtitle: 'موجّه للبلومبي، الكهربائي، الصباغ والنجار',
    totalSeconds: 15,
    scenes: [
      {
        id: 'c1',
        timeRange: 'ثانية 0 - 3',
        startSec: 0,
        endSec: 3,
        label: 'المشكل',
        shotDirection: 'حرفي قاعد يستنى مع الدوزان ديالو',
        spokenLine: 'عندك صنعة في يديك وبصح ناقصينك الزبائن في ولايتك؟',
        bgImage: promoCraftsmenImg,
        accentColor: '#ef4444',
        renderType: 'photo_card'
      },
      {
        id: 'c2',
        timeRange: 'ثانية 3 - 10',
        startSec: 3,
        endSec: 10,
        label: 'الحل',
        shotDirection: 'عرض طلبات الزبائن في التطبيق واتصال الحرفي بالزبون',
        spokenLine: 'في Khadam DZ يلحقوك طلبات الزبائن مباشرة بلا سمسار، وعندك 50 نقطة هدية غير تسجل.',
        bgImage: promoAadlImg,
        accentColor: '#10b981',
        renderType: 'photo_card'
      },
      {
        id: 'c3',
        timeRange: 'ثانية 10 - 15',
        startSec: 10,
        endSec: 15,
        label: 'النهاية',
        shotDirection: 'الحرفي يخدم فرحان ويسلّم على الزبون',
        spokenLine: 'سجل ضرك وابدأ تخدم على روحك!',
        bgImage: promoAppImg,
        accentColor: '#f59e0b',
        renderType: 'photo_card'
      }
    ]
  }
];

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawKineticDarijaSubtitles(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spokenLine: string,
  progress: number,
  accentColor: string,
  highlightWords: string[] = []
) {
  const words = spokenLine.trim().split(/\s+/);
  if (words.length === 0) return;

  // Show active 6-8 word window synced with scene progress (TikTok/Facebook Reels caption style)
  const chunkSize = 7;
  const totalChunks = Math.max(1, Math.ceil(words.length / chunkSize));
  const chunkIdx = Math.min(totalChunks - 1, Math.floor(progress * totalChunks));
  const chunkWords = words.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
  const chunkText = chunkWords.join(' ');

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = '900 38px sans-serif';
  const lines = wrapArabicLines(ctx, chunkText, W - 90).slice(0, 3);

  const lineHeight = 52;
  const blockHeight = lines.length * lineHeight + 28;
  const baseY = H - 140 - blockHeight;

  // Subtle dark pill backdrop behind captions for readability
  ctx.fillStyle = 'rgba(6, 10, 22, 0.72)';
  drawRoundRect(ctx, 28, baseY - 12, W - 56, blockHeight + 16, 22);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  lines.forEach((line, idx) => {
    const y = baseY + 38 + idx * lineHeight;
    const isHighlightedLine = highlightWords.some((hw) => line.includes(hw));
    ctx.strokeStyle = '#030712';
    ctx.lineWidth = 10;
    ctx.strokeText(line, W / 2, y);

    ctx.fillStyle = isHighlightedLine ? (accentColor === '#ef4444' ? '#22d3ee' : '#22d3ee') : '#ffffff';
    ctx.fillText(line, W / 2, y);
  });

  ctx.restore();
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

interface PromoVideo15sStudioProps {
  appUrl: string;
  isDark: boolean;
}

export const PromoVideo15sStudio: React.FC<PromoVideo15sStudioProps> = ({
  appUrl,
  isDark
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('fb_reel_58s_khadam');
  const [scenes, setScenes] = useState<VideoScene[]>(() =>
    SCRIPT_PRESETS[0].scenes.map((s) => ({ ...s }))
  );
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [exportStatusMsg, setExportStatusMsg] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);

  // Darija Voiceover (TTS / Master Human Track) state
  const [selectedVoice, setSelectedVoice] = useState<string>('master_ref');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<boolean>(false);
  const [audioErrorMsg, setAudioErrorMsg] = useState<string | null>(null);
  const [audioClips, setAudioClips] = useState<Record<string, GeneratedAudioClip>>({});
  const [recordingSceneId, setRecordingSceneId] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<'native_mp4' | 'canvas_studio'>('native_mp4');
  const [isRenderingServerMp4, setIsRenderingServerMp4] = useState<boolean>(false);
  const [serverVideoUrl, setServerVideoUrl] = useState<string | null>(null);
  const [serverDownloadUrl, setServerDownloadUrl] = useState<string | null>(null);
  const [serverVideoDuration, setServerVideoDuration] = useState<number>(0);
  const [serverVideoError, setServerVideoError] = useState<string | null>(null);
  const [isDownloadingLocal, setIsDownloadingLocal] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const animTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const decodedBuffersRef = useRef<Record<string, AudioBuffer>>({});
  const activeAudioSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const customAudioB64Ref = useRef<Record<string, string>>({});
  const videoBlobRef = useRef<Blob | null>(null);
  const serverJobIdRef = useRef<string | null>(null);

  const totalDuration = useMemo(() => {
    const last = scenes[scenes.length - 1];
    return last ? Math.max(15, last.endSec) : 58;
  }, [scenes]);

  const hasReadyAudio = useMemo(() => {
    return scenes.some((s) => Boolean(audioClips[s.id]?.durationSec));
  }, [scenes, audioClips]);

  useEffect(() => {
    const srcs = [promoAadlImg, promoCraftsmenImg, promoAppImg];
    srcs.forEach((src) => {
      if (!imagesCacheRef.current[src]) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = src;
        imagesCacheRef.current[src] = img;
      }
    });
    return () => {
      setServerVideoUrl((prev) => {
        if (prev && prev.startsWith('blob:')) {
          URL.revokeObjectURL(prev);
        }
        return null;
      });
    };
  }, []);

  const stopActiveAudio = () => {
    activeAudioSourcesRef.current.forEach((srcNode) => {
      try {
        srcNode.stop();
        srcNode.disconnect();
      } catch {}
    });
    activeAudioSourcesRef.current = [];
  };

  const ensureAudioContext = async (): Promise<AudioContext | null> => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const handleToggleMicRecordScene = async (scene: VideoScene) => {
    if (recordingSceneId) {
      try {
        micRecorderRef.current?.stop();
      } catch {}
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setAudioErrorMsg('متصفحك لا يدعم التسجيل المباشر بالميكروفون.');
      return;
    }

    setAudioErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      micRecorderRef.current = recorder;
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        try {
          micStreamRef.current?.getTracks().forEach((t) => t.stop());
          micStreamRef.current = null;
          setRecordingSceneId(null);

          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const arrBuf = await blob.arrayBuffer();
          const b64Bytes = new Uint8Array(arrBuf);
          let binStr = '';
          for (let i = 0; i < b64Bytes.length; i++) {
            binStr += String.fromCharCode(b64Bytes[i]);
          }
          customAudioB64Ref.current[scene.id] = btoa(binStr);

          const ctx = await ensureAudioContext();
          if (!ctx) return;
          const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
          decodedBuffersRef.current[scene.id] = decoded;

          const dur = Number(decoded.duration.toFixed(2));
          setAudioClips((prev) => ({
            ...prev,
            [scene.id]: {
              id: scene.id,
              audioBase64: 'mic-recorded',
              mimeType: 'audio/webm',
              durationSec: dur
            }
          }));

          // Adjust timeline if recorded clip exceeds scene window
          setScenes((prev) => {
            let cursor = 0;
            return prev.map((sc) => {
              const currentLen = Math.max(2.5, sc.endSec - sc.startSec);
              const targetLen =
                sc.id === scene.id
                  ? Math.max(currentLen, Math.ceil((dur + 0.5) * 10) / 10)
                  : currentLen;
              const nextSc = {
                ...sc,
                startSec: Number(cursor.toFixed(1)),
                endSec: Number((cursor + targetLen).toFixed(1))
              };
              cursor += targetLen;
              return nextSc;
            });
          });
          setExportStatusMsg(`✅ تم تسجيل صوتك للمشهد (${dur.toFixed(1)} ثا) ومزامنته مع الفيديو.`);
        } catch {
          setRecordingSceneId(null);
          setAudioErrorMsg('تعذر حفظ التسجيل الصوتي للمشهد.');
        }
      };

      setRecordingSceneId(scene.id);
      setElapsedSec(scene.startSec + 0.3);
      recorder.start();
    } catch {
      setRecordingSceneId(null);
      setAudioErrorMsg('يرجى السماح بالوصول للميكروفون في المتصفح لتسجيل صوتك.');
    }
  };

  const scheduleVoiceoverPlayback = async (
    fromSec: number,
    destinationNode?: AudioNode
  ) => {
    stopActiveAudio();
    const ctx = await ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.05;
    for (const sc of scenes) {
      const buf = decodedBuffersRef.current[sc.id];
      if (!buf) continue;
      const clipStart = sc.startSec + 0.15;
      const clipEnd = clipStart + buf.duration;
      if (clipEnd <= fromSec) continue;

      const source = ctx.createBufferSource();
      source.buffer = buf;
      source.connect(ctx.destination);
      if (destinationNode) {
        source.connect(destinationNode);
      }

      if (fromSec <= clipStart) {
        const delay = clipStart - fromSec;
        source.start(now + delay);
      } else {
        const offset = fromSec - clipStart;
        source.start(now, Math.min(buf.duration - 0.05, Math.max(0, offset)));
      }
      activeAudioSourcesRef.current.push(source);
    }
  };

  const currentSceneIndex = useMemo(() => {
    const idx = scenes.findIndex((s) => elapsedSec >= s.startSec && elapsedSec < s.endSec);
    return idx >= 0 ? idx : scenes.length - 1;
  }, [elapsedSec, scenes]);

  const currentScene = scenes[currentSceneIndex] || scenes[0];

  const drawFrameOnCanvas = (sec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    const activeIdx = Math.max(
      0,
      scenes.findIndex((s) => sec >= s.startSec && sec < s.endSec)
    );
    const sc = scenes[activeIdx] || scenes[scenes.length - 1];
    const sceneDuration = Math.max(1, sc.endSec - sc.startSec);
    const localProgress = Math.min(1, Math.max(0, (sec - sc.startSec) / sceneDuration));

    // Base dark canvas
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    if (sc.renderType === 'photo_card' || sc.renderType === 'hook_problem') {
      // Background photo with smooth Ken Burns zoom
      const img = imagesCacheRef.current[sc.bgImage];
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = 1.04 + localProgress * 0.1;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = W / H;
        let drawW = W * scale;
        let drawH = H * scale;
        if (imgAspect > canvasAspect) drawW = drawH * imgAspect;
        else drawH = drawW / imgAspect;
        const dx = (W - drawW) / 2;
        const dy = (H - drawH) / 2;
        ctx.save();
        ctx.globalAlpha = sc.renderType === 'hook_problem' ? 0.62 : 0.75;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      }

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(6, 10, 22, 0.88)');
      grad.addColorStop(0.38, 'rgba(6, 10, 22, 0.35)');
      grad.addColorStop(0.7, 'rgba(6, 10, 22, 0.65)');
      grad.addColorStop(1, 'rgba(6, 10, 22, 0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (sc.renderType === 'hook_problem') {
        // Urgent floating repair problem badges (just like opening reel hook)
        const badges = [
          { emoji: '🧺', label: 'ماشينة لافي طاحت أون بان؟', color: '#ef4444' },
          { emoji: '❄️', label: 'فريغو ما يبرّدش؟', color: '#06b6d4' },
          { emoji: '🚰', label: 'تسرب ماء في الدار؟', color: '#f59e0b' },
          { emoji: '⚡', label: 'تريسيتي طافية؟', color: '#a855f7' }
        ];
        badges.forEach((b, i) => {
          const appear = Math.min(1, Math.max(0, (localProgress - i * 0.14) * 3.5));
          if (appear <= 0) return;
          const by = 220 + i * 104 - (1 - appear) * 20;
          ctx.save();
          ctx.globalAlpha = appear;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          drawRoundRect(ctx, 56, by, W - 112, 82, 20);
          ctx.fill();
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 30px sans-serif';
          ctx.fillText(`${b.emoji}  ${b.label}`, W - 82, by + 51);
          ctx.restore();
        });
      }
    } else {
      // High-Resolution Mobile Screen Frame Background (Scenes 2..6)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Phone bezel centered
      const phoneX = 42;
      const phoneY = 128;
      const phoneW = W - 84;
      const phoneH = H - 360;

      ctx.save();
      ctx.fillStyle = '#ffffff';
      drawRoundRect(ctx, phoneX, phoneY, phoneW, phoneH, 34);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.clip();

      // Khadam DZ Green App Header inside phone frame
      ctx.fillStyle = '#059669';
      ctx.fillRect(phoneX, phoneY, phoneW, 74);
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 26px sans-serif';
      ctx.fillText('خدّام ديزاد · Khadam DZ', phoneX + phoneW - 22, phoneY + 46);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#d1fae5';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('🇩🇿 58 ولاية', phoneX + 22, phoneY + 45);

      if (sc.renderType === 'app_feed_scroll') {
        const feedCards = [
          { title: 'تصليح ماشينة لافي LG', wilaya: '16 الجزائر · باب الزوار', craft: 'تصليح أجهزة', time: 'منذ دقيقتين', offers: '2 عروض' },
          { title: 'تركيب وصيانة مكيف Split', wilaya: '09 البليدة · بوفاريك', craft: 'تبريد وتكييف', time: 'منذ 5 دقائق', offers: '3 عروض' },
          { title: 'تسرب ماء تحت لافابو المطبخ', wilaya: '31 وهران · بئر الجير', craft: 'سباك (بلومبي)', time: 'منذ 9 دقائق', offers: '1 عرض' },
          { title: 'تغيير طابلو كهرباء الدار', wilaya: '19 سطيف · العلمة', craft: 'كهربائي', time: 'منذ 12 دقيقة', offers: '2 عروض' },
          { title: 'صبيغة صالون شقة عدل AADL', wilaya: '25 قسنطينة · علي منجلي', craft: 'دهان وديكور', time: 'منذ 18 دقيقة', offers: '4 عروض' }
        ];
        const scrollOffset = localProgress * 290;
        feedCards.forEach((card, i) => {
          const cy = phoneY + 96 + i * 165 - scrollOffset;
          if (cy + 148 < phoneY + 74 || cy > phoneY + phoneH) return;

          ctx.fillStyle = '#f8fafc';
          drawRoundRect(ctx, phoneX + 18, cy, phoneW - 36, 146, 18);
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#059669';
          ctx.font = '800 17px sans-serif';
          ctx.fillText(`${card.time} · ${card.craft}`, phoneX + phoneW - 34, cy + 30);

          ctx.fillStyle = '#0f172a';
          ctx.font = '900 23px sans-serif';
          ctx.fillText(card.title, phoneX + phoneW - 34, cy + 68);

          ctx.fillStyle = '#475569';
          ctx.font = '700 18px sans-serif';
          ctx.fillText(`📍 ${card.wilaya}`, phoneX + phoneW - 34, cy + 102);

          ctx.fillStyle = '#d1fae5';
          drawRoundRect(ctx, phoneX + 34, cy + 92, 118, 36, 10);
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.fillStyle = '#065f46';
          ctx.font = '900 17px sans-serif';
          ctx.fillText(card.offers, phoneX + 93, cy + 116);
        });

        // Floating blue "+ أضف طلبك" button inside phone UI
        ctx.fillStyle = '#0284c7';
        drawRoundRect(ctx, phoneX + 24, phoneY + phoneH - 76, 190, 54, 27);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px sans-serif';
        ctx.fillText('+ أضف طلبك', phoneX + 119, phoneY + phoneH - 42);
      }

      if (sc.renderType === 'request_detail_circle') {
        const innerScroll = Math.max(0, (localProgress - 0.35) * 160);
        const topY = phoneY + 94 - innerScroll;

        // Open request card
        ctx.fillStyle = '#f8fafc';
        drawRoundRect(ctx, phoneX + 18, topY, phoneW - 36, 265, 20);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#059669';
        ctx.font = '900 21px sans-serif';
        ctx.fillText('منذ دقيقتين', phoneX + phoneW - 36, topY + 38);

        // Animated hand-drawn RED CIRCLE around "منذ دقيقتين"
        const circleProgress = Math.min(1, localProgress * 3);
        if (circleProgress > 0.05) {
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const cx = phoneX + phoneW - 96;
          const cy = topY + 31;
          ctx.ellipse(cx, cy, 78, 25, -0.05, 0, Math.PI * 2 * circleProgress);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = '#0f172a';
        ctx.font = '900 25px sans-serif';
        ctx.fillText('تصليح ماشينة لافي أوتوماتيك', phoneX + phoneW - 36, topY + 84);
        ctx.fillStyle = '#334155';
        ctx.font = '700 19px sans-serif';
        ctx.fillText('الماشينة ما رايش تدور وخرجت كود خطأ في الطابلو', phoneX + phoneW - 36, topY + 122);
        ctx.fillText('📍 الجزائر العاصمة · باب الزوار (إيطاج 4)', phoneX + phoneW - 36, topY + 158);

        ctx.fillStyle = '#10b981';
        drawRoundRect(ctx, phoneX + 36, topY + 188, phoneW - 72, 54, 14);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 21px sans-serif';
        ctx.fillText('✓ تم استلام عرضين من حرفيين معتمدين', phoneX + phoneW / 2, topY + 222);

        // Craftsman Replies Section
        const replies = [
          { name: 'كريم مصلح أجهزة', badge: '✓ خلاص تفاهمت مع الزبون', stars: '★ 4.9', eta: 'جايك بعد 20 دقيقة', bg: '#ecfdf5', border: '#10b981' },
          { name: 'ياسين إلكتروميناجي', badge: 'متوفر الآن للخدمة', stars: '★ 4.8', eta: 'مستعد للتنقل ضرك', bg: '#ffffff', border: '#cbd5e1' }
        ];
        replies.forEach((rep, idx) => {
          const ry = topY + 286 + idx * 142;
          ctx.fillStyle = rep.bg;
          drawRoundRect(ctx, phoneX + 18, ry, phoneW - 36, 126, 18);
          ctx.fill();
          ctx.strokeStyle = rep.border;
          ctx.lineWidth = idx === 0 ? 3 : 2;
          ctx.stroke();

          ctx.textAlign = 'right';
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 22px sans-serif';
          ctx.fillText(rep.name, phoneX + phoneW - 36, ry + 38);

          ctx.textAlign = 'left';
          ctx.fillStyle = '#f59e0b';
          ctx.font = '900 20px sans-serif';
          ctx.fillText(rep.stars, phoneX + 36, ry + 38);

          ctx.textAlign = 'right';
          ctx.fillStyle = idx === 0 ? '#047857' : '#0369a1';
          ctx.font = '900 19px sans-serif';
          ctx.fillText(rep.badge, phoneX + phoneW - 36, ry + 76);

          ctx.fillStyle = '#475569';
          ctx.font = '700 17px sans-serif';
          ctx.fillText(rep.eta, phoneX + phoneW - 36, ry + 108);
        });
      }

      if (sc.renderType === 'add_request_form') {
        const fx = phoneX + 24;
        const fy = phoneY + 96;
        const fw = phoneW - 48;

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 24px sans-serif';
        ctx.fillText('+ أضف طلبك الجديد مجاناً', fx + fw, fy + 28);

        // Typing animation for description
        const fullDesc = 'نحتاج مصلح ماشينة لافي عاجل في الدار';
        const typedLen = Math.min(fullDesc.length, Math.floor(localProgress * 1.8 * fullDesc.length));
        const typedDesc = fullDesc.slice(0, typedLen);

        const fields = [
          { label: 'نوع الحرفة المطلوبة', value: 'تصليح الأجهزة الكهرومنزلية 🔧' },
          { label: 'وصف العطب', value: typedDesc || '|' },
          { label: 'الولاية والبلدية', value: '16 الجزائر · باب الزوار 📍' },
          { label: 'رقم الهاتف للتواصل', value: localProgress > 0.35 ? '0554 21 ** **' : '0554...' }
        ];

        fields.forEach((f, idx) => {
          const itemY = fy + 56 + idx * 102;
          ctx.textAlign = 'right';
          ctx.fillStyle = '#475569';
          ctx.font = '800 17px sans-serif';
          ctx.fillText(f.label, fx + fw, itemY + 20);

          ctx.fillStyle = '#f8fafc';
          drawRoundRect(ctx, fx, itemY + 30, fw, 56, 14);
          ctx.fill();
          ctx.strokeStyle = idx === 1 && localProgress < 0.6 ? '#0284c7' : '#cbd5e1';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = '800 19px sans-serif';
          ctx.fillText(f.value, fx + fw - 14, itemY + 65);
        });

        // Terms checkbox
        const chkY = fy + 474;
        ctx.fillStyle = localProgress > 0.55 ? '#10b981' : '#e2e8f0';
        drawRoundRect(ctx, fx + fw - 30, chkY, 28, 28, 7);
        ctx.fill();
        if (localProgress > 0.55) {
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 19px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✓', fx + fw - 16, chkY + 21);
        }
        ctx.textAlign = 'right';
        ctx.fillStyle = '#334155';
        ctx.font = '700 17px sans-serif';
        ctx.fillText('أوافق على إرسال الطلب للحرفيين القريبين', fx + fw - 42, chkY + 20);

        // Big Green Submit CTA Button
        const btnY = fy + 528;
        const pressed = localProgress > 0.85;
        ctx.fillStyle = pressed ? '#047857' : '#10b981';
        drawRoundRect(ctx, fx, btnY, fw, 68, 18);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 26px sans-serif';
        ctx.fillText(pressed ? '✓ تم نشر طلبك بنجاح!' : 'نشر الطلب مجاناً ✓', fx + fw / 2, btnY + 43);

        // Animated BLUE ARROW pointing at "نشر الطلب"
        const bounce = Math.sin(localProgress * Math.PI * 6) * 10;
        const ax = fx + 85;
        const ay = btnY - 58 + bounce;
        ctx.save();
        ctx.strokeStyle = '#0284c7';
        ctx.fillStyle = '#0284c7';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ax - 30, ay - 35);
        ctx.lineTo(ax + 12, ay + 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax + 20, ay + 20);
        ctx.lineTo(ax - 8, ay + 18);
        ctx.lineTo(ax + 18, ay - 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (sc.renderType === 'craftsman_profile') {
        const px = phoneX + 22;
        const py = phoneY + 94;
        const pw = phoneW - 44;

        // Profile header
        ctx.fillStyle = '#ecfdf5';
        drawRoundRect(ctx, px, py, pw, 155, 22);
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 25px sans-serif';
        ctx.fillText('محمد بلومبي وتصليح أجهزة', px + pw - 22, py + 44);

        ctx.fillStyle = '#047857';
        ctx.font = '800 18px sans-serif';
        ctx.fillText('✓ حرفي معتمد · خبرة 9 سنوات · الجزائر', px + pw - 22, py + 78);

        ctx.fillStyle = '#f59e0b';
        ctx.font = '900 22px sans-serif';
        ctx.fillText('★★★★★  4.9  (34 تقييم حقيقي)', px + pw - 22, py + 118);

        // Work photos strip
        const photosY = py + 174;
        const img1 = imagesCacheRef.current[promoCraftsmenImg];
        const img2 = imagesCacheRef.current[promoAppImg];
        const halfW = (pw - 14) / 2;
        if (img1 && img1.complete) {
          ctx.save();
          drawRoundRect(ctx, px, photosY, halfW, 175, 16);
          ctx.clip();
          ctx.drawImage(img1, px, photosY, halfW, 175);
          ctx.restore();
        }
        if (img2 && img2.complete) {
          ctx.save();
          drawRoundRect(ctx, px + halfW + 14, photosY, halfW, 175, 16);
          ctx.clip();
          ctx.drawImage(img2, px + halfW + 14, photosY, halfW, 175);
          ctx.restore();
        }

        // Client Reviews
        const reviews = [
          { client: 'أمير · حيدرة', txt: 'الله يبارك، جا في الوقت وصلّح الماشينة فـ 25 دقيقة!' },
          { client: 'سارة · باب الزوار', txt: 'خدمة متقونة وسعر معقول بزاف، يعطيه الصحة.' }
        ];
        reviews.forEach((rv, idx) => {
          const ry = photosY + 194 + idx * 116;
          ctx.fillStyle = '#f8fafc';
          drawRoundRect(ctx, px, ry, pw, 102, 16);
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = 'right';
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 19px sans-serif';
          ctx.fillText(`${rv.client}   ★★★★★`, px + pw - 18, ry + 36);
          ctx.fillStyle = '#334155';
          ctx.font = '700 18px sans-serif';
          ctx.fillText(rv.txt, px + pw - 18, ry + 74);
        });
      }

      if (sc.renderType === 'all_crafts_outro') {
        if (localProgress < 0.65) {
          // 90+ Crafts colorful grid
          const craftsGrid = [
            { icon: '🔧', name: 'سباك (بلومبي)' },
            { icon: '⚡', name: 'كهربائي' },
            { icon: '🎨', name: 'دهان وديكور' },
            { icon: '❄️', name: 'تبريد وتكييف' },
            { icon: '🧱', name: 'بنّاء وترميم' },
            { icon: '🪚', name: 'نجار أثاث' },
            { icon: '🧺', name: 'تصليح أجهزة' },
            { icon: '🪟', name: 'ألمنيوم وزجاج' }
          ];
          const gx = phoneX + 20;
          const gy = phoneY + 98;
          const colW = (phoneW - 54) / 2;

          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 24px sans-serif';
          ctx.fillText('أكثر من 90 حرفة في 58 ولاية 🇩🇿', phoneX + phoneW / 2, gy + 26);

          craftsGrid.forEach((c, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const cx = gx + col * (colW + 14);
            const cy = gy + 48 + row * 124;
            const activePulse = Math.floor(localProgress * 12) % craftsGrid.length === idx;

            ctx.fillStyle = activePulse ? '#ecfdf5' : '#f8fafc';
            drawRoundRect(ctx, cx, cy, colW, 108, 18);
            ctx.fill();
            ctx.strokeStyle = activePulse ? '#10b981' : '#cbd5e1';
            ctx.lineWidth = activePulse ? 3.5 : 2;
            ctx.stroke();

            ctx.font = '900 34px sans-serif';
            ctx.fillText(c.icon, cx + colW / 2, cy + 48);
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 19px sans-serif';
            ctx.fillText(c.name, cx + colW / 2, cy + 88);
          });
        } else {
          // Brand Logo & CTA Finale
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(phoneX, phoneY + 74, phoneW, phoneH - 74);

          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#34d399';
          ctx.font = '900 54px sans-serif';
          ctx.fillText('خدّام ديزاد', phoneX + phoneW / 2, phoneY + 260);

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 42px sans-serif';
          ctx.fillText('Khadam DZ', phoneX + phoneW / 2, phoneY + 322);

          ctx.fillStyle = '#a7f3d0';
          ctx.font = '800 24px sans-serif';
          ctx.fillText('حرفي قريب ليك في أقل من 5 دقائق', phoneX + phoneW / 2, phoneY + 390);

          ctx.fillStyle = '#fbbf24';
          drawRoundRect(ctx, phoneX + 56, phoneY + 450, phoneW - 112, 74, 20);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 26px sans-serif';
          ctx.fillText('سجّل واطلب ضرك باطل ✓', phoneX + phoneW / 2, phoneY + 497);
        }
      }

      ctx.restore();
    }

    // Top Video Progress Bar
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(32, 26, W - 64, 9);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(32, 26, ((W - 64) * Math.min(totalDuration, sec)) / totalDuration, 9);

    // Top Brand Header + Timer
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px sans-serif';
    ctx.fillText('Khadam DZ · خدّام ديزاد 🇩🇿', W - 36, 82);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '800 24px sans-serif';
    ctx.fillText(`${Math.min(totalDuration, Math.ceil(sec))} / ${Math.round(totalDuration)}ثا`, 36, 82);

    // Kinetic Darija Subtitles (centered lower half, white + cyan with dark outline)
    drawKineticDarijaSubtitles(
      ctx,
      W,
      H,
      sc.spokenLine,
      localProgress,
      sc.accentColor,
      sc.highlightWords || []
    );

    // Bottom Official URL Pill
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 24px sans-serif';
    ctx.fillText(appUrl.replace(/^https?:\/\//, ''), W / 2, H - 44);
  };

  useEffect(() => {
    drawFrameOnCanvas(elapsedSec);
  }, [elapsedSec, scenes, appUrl, totalDuration]);

  useEffect(() => {
    if (!isPlaying || isExportingVideo) return;
    const startTs = performance.now() - elapsedSec * 1000;
    const tick = (nowTs: number) => {
      const nextSec = (nowTs - startTs) / 1000;
      if (nextSec >= totalDuration) {
        stopActiveAudio();
        setElapsedSec(0);
        setIsPlaying(false);
        return;
      }
      setElapsedSec(nextSec);
      animTimerRef.current = requestAnimationFrame(tick);
    };
    animTimerRef.current = requestAnimationFrame(tick);
    return () => {
      if (animTimerRef.current) cancelAnimationFrame(animTimerRef.current);
    };
  }, [isPlaying, isExportingVideo, totalDuration]);

  const fetchVerifiedMp4Blob = async (videoUrl: string, jobId: string): Promise<Blob> => {
    // 1. Primary path: in-page credentialed fetch so browser cookies stay attached (prevents Android DownloadManager Cookie Check HTML)
    try {
      const binResp = await fetch(videoUrl, { credentials: 'include' });
      const ct = (binResp.headers.get('content-type') || '').toLowerCase();
      if (binResp.ok && !ct.includes('text/html')) {
        const rawBlob = await binResp.blob();
        if (rawBlob.size > 20000) {
          return new Blob([rawBlob], { type: 'video/mp4' });
        }
      }
    } catch {
      // Fall through to POST base64 fallback
    }

    // 2. Fallback path: fetch raw MP4 bytes over POST JSON (immune to any proxy GET interstitials)
    const b64Resp = await fetch('/api/promo-video/video-b64', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId })
    });
    const b64Json = await b64Resp.json();
    if (!b64Resp.ok || !b64Json?.success || !b64Json?.base64) {
      throw new Error(b64Json?.error || 'تعذر تحميل ملف الفيديو MP4 بشكل آمن.');
    }
    const arrBuf = base64ToArrayBuffer(b64Json.base64);
    return new Blob([arrBuf], { type: 'video/mp4' });
  };

  const buildPhoneReadyMp4 = async (
    targetScenes: VideoScene[],
    voice = selectedVoice,
    presetId = selectedPresetId
  ) => {
    setIsRenderingServerMp4(true);
    setServerVideoError(null);
    const effectiveVoice =
      presetId === 'fb_reel_58s_khadam' ? voice : voice === 'master_ref' ? 'Charon' : voice;
    try {
      const resp = await fetch('/api/promo-video/render-mp4', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenes: targetScenes.map((s) => ({
            id: s.id,
            label: s.label,
            spokenLine: s.spokenLine,
            renderType: s.renderType,
            startSec: s.startSec,
            endSec: s.endSec,
            highlightWords: s.highlightWords
          })),
          appUrl,
          voiceName: effectiveVoice,
          customAudioMap: customAudioB64Ref.current
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success || !data?.videoUrl) {
        throw new Error(data?.error || 'تعذر تجهيز الفيديو بالصوت حالياً.');
      }

      serverJobIdRef.current = data.jobId;
      const verifiedBlob = await fetchVerifiedMp4Blob(data.videoUrl, data.jobId);
      videoBlobRef.current = verifiedBlob;
      const localBlobUrl = URL.createObjectURL(verifiedBlob);

      setServerVideoUrl((prev) => {
        if (prev && prev.startsWith('blob:')) {
          URL.revokeObjectURL(prev);
        }
        return localBlobUrl;
      });
      setServerDownloadUrl(localBlobUrl);
      setServerVideoDuration(Number(data.durationSec) || totalDuration);
      setExportStatusMsg('✅ الفيديو جاهز بالصوت الأصلي (خدّام ديزاد) وبصيغة MP4 متوافقة مع كل الهواتف!');
    } catch (err: any) {
      setServerVideoError(err?.message || 'تعذر تجهيز الفيديو للهاتف، يرجى إعادة المحاولة.');
    } finally {
      setIsRenderingServerMp4(false);
    }
  };

  useEffect(() => {
    buildPhoneReadyMp4(SCRIPT_PRESETS[0].scenes, 'master_ref', 'fb_reel_58s_khadam');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectPreset = (preset: DarijaScriptPreset) => {
    stopActiveAudio();
    const cloned = preset.scenes.map((s) => ({ ...s }));
    setSelectedPresetId(preset.id);
    setScenes(cloned);
    setAudioClips({});
    decodedBuffersRef.current = {};
    customAudioB64Ref.current = {};
    setAudioErrorMsg(null);
    setExportStatusMsg(null);
    setElapsedSec(0);
    setIsPlaying(false);
    const nextVoice = preset.id === 'fb_reel_58s_khadam' ? selectedVoice : 'Charon';
    buildPhoneReadyMp4(cloned, nextVoice, preset.id);
  };

  const handleSceneLineChange = (index: number, newText: string) => {
    setScenes((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], spokenLine: newText };
      return copy;
    });
  };

  const handleDownloadLocalBlob = async () => {
    setIsDownloadingLocal(true);
    try {
      let blob = videoBlobRef.current;
      if (!blob && serverJobIdRef.current) {
        blob = await fetchVerifiedMp4Blob(
          `/api/promo-video/video/${serverJobIdRef.current}.mp4`,
          serverJobIdRef.current
        );
        videoBlobRef.current = blob;
      }
      if (!blob) {
        await buildPhoneReadyMp4(scenes, selectedVoice, selectedPresetId);
        blob = videoBlobRef.current;
      }
      if (!blob) throw new Error('الفيديو غير جاهز بعد');

      const filename = `khadam-dz-ad-${Math.round(serverVideoDuration || totalDuration)}s.mp4`;
      triggerBlobDownload(blob, filename);
      setExportStatusMsg('✅ تم حفظ ملف MP4 الحقيقي على هاتفك بنجاح بدون صفحة خطأ!');
    } catch (err: any) {
      setServerVideoError(err?.message || 'تعذر تنزيل الملف، جرب زر المشاركة وحفظه في الملفات.');
    } finally {
      setIsDownloadingLocal(false);
    }
  };

  const handleShareLocalBlob = async () => {
    try {
      let blob = videoBlobRef.current;
      if (!blob && serverJobIdRef.current) {
        blob = await fetchVerifiedMp4Blob(
          `/api/promo-video/video/${serverJobIdRef.current}.mp4`,
          serverJobIdRef.current
        );
        videoBlobRef.current = blob;
      }
      if (!blob) return;

      const filename = `khadam-dz-ad-${Math.round(serverVideoDuration || totalDuration)}s.mp4`;
      const mp4File = new File([blob], filename, { type: 'video/mp4' });
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [mp4File] }))) {
        await nav.share({
          files: [mp4File],
          title: 'فيديو إعلاني - خدّام ديزاد (Khadam DZ)',
          text: `تطبيق خدّام ديزاد لطلب الحرفيين عبر 58 ولاية: ${appUrl}`
        });
        setExportStatusMsg('✅ تم فتح قائمة المشاركة — يمكنك حفظه في المعرض أو نشره مباشرة على فيسبوك وتيك توك.');
      } else {
        triggerBlobDownload(blob, filename);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        handleDownloadLocalBlob();
      }
    }
  };

  const handleGenerateDarijaAudio = async () => {
    setIsGeneratingAudio(true);
    setAudioErrorMsg(null);
    setExportStatusMsg(null);
    try {
      if (selectedVoice === 'master_ref' && selectedPresetId === 'fb_reel_58s_khadam') {
        const audioResp = await fetch('/promo/khadam_master_voice.mp3', { credentials: 'include' });
        if (audioResp.ok) {
          const arrBuf = await audioResp.arrayBuffer();
          const ctx = await ensureAudioContext();
          if (ctx) {
            const decoded = await ctx.decodeAudioData(arrBuf);
            // Map entire track to first scene for seamless Canvas studio playback
            const firstId = scenes[0]?.id || 'f1';
            decodedBuffersRef.current = { [firstId]: decoded };
            setAudioClips({
              [firstId]: {
                id: firstId,
                audioBase64: 'master-ref',
                mimeType: 'audio/mp3',
                durationSec: Number(decoded.duration.toFixed(2))
              }
            });
          }
          await buildPhoneReadyMp4(scenes, 'master_ref', selectedPresetId);
          return;
        }
      }

      const resp = await fetch('/api/promo-video/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceName: selectedVoice === 'master_ref' ? 'Charon' : selectedVoice,
          scenes: scenes.map((s) => ({
            id: s.id,
            spokenLine: s.spokenLine,
            style:
              'Natural, enthusiastic Algerian Arabic (Darija) voiceover narrator for a vertical Facebook & TikTok ad, warm confident tone, clear pronunciation'
          }))
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success || !Array.isArray(data.clips)) {
        throw new Error(data?.error || 'تعذر توليد الصوت بالدارجة.');
      }

      const ctx = await ensureAudioContext();
      const clipMap: Record<string, GeneratedAudioClip> = {};
      const newDecoded: Record<string, AudioBuffer> = {};

      for (const clip of data.clips as GeneratedAudioClip[]) {
        clipMap[clip.id] = clip;
        if (ctx && clip.audioBase64) {
          const arrBuf = base64ToArrayBuffer(clip.audioBase64);
          const audioBuf = await ctx.decodeAudioData(arrBuf);
          newDecoded[clip.id] = audioBuf;
        }
      }

      decodedBuffersRef.current = newDecoded;
      setAudioClips(clipMap);

      // Sync scene end times seamlessly to actual spoken duration (+0.6s pause) so voiceover & animation stay 100% aligned
      setScenes((prev) => {
        let cursor = 0;
        return prev.map((sc) => {
          const defaultLen = Math.max(3, sc.endSec - sc.startSec);
          const clipDur = newDecoded[sc.id]?.duration || clipMap[sc.id]?.durationSec || 0;
          const sceneLen = clipDur > 0 ? Math.max(defaultLen * 0.75, Math.ceil((clipDur + 0.65) * 10) / 10) : defaultLen;
          const updated: VideoScene = {
            ...sc,
            startSec: Number(cursor.toFixed(1)),
            endSec: Number((cursor + sceneLen).toFixed(1))
          };
          cursor += sceneLen;
          return updated;
        });
      });

      setExportStatusMsg('✅ تم توليد التعليق الصوتي بالدارجة بنجاح ومزامنته مع الفيديو! اضغط معاينة أو تحميل MP4.');
    } catch (err: any) {
      setAudioErrorMsg(err?.message || 'تعذر توليد الصوت بالدارجة حالياً.');
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const fullFormattedScript = useMemo(() => {
    return [
      `🎬 سكريبت إعلاني جاهز (${Math.round(totalDuration)} ثانية · باللهجة الجزائرية) - Khadam DZ:`,
      '',
      ...scenes.map(
        (s) =>
          `${s.timeRange}: ${s.label}\n📹 المشهد: ${s.shotDirection}\n🎙️ التعليق الصوتي: "${s.spokenLine}"`
      ),
      '',
      `🔗 الرابط: ${appUrl}`
    ].join('\n');
  }, [scenes, appUrl, totalDuration]);

  const handleCopyScript = () => {
    navigator.clipboard?.writeText(fullFormattedScript);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleExportVideo = async (format: 'mp4' | 'webm') => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setExportStatusMsg('متصفحك لا يدعم تسجيل الفيديو المباشر؛ يمكنك تصوير الشاشة أو نسخ السكريبت.');
      return;
    }

    stopActiveAudio();
    setIsPlaying(false);
    setIsExportingVideo(true);
    setExportStatusMsg(
      hasReadyAudio
        ? `جاري تسجيل الفيديو مع التعليق الصوتي (${Math.round(totalDuration)} ثا)...`
        : `جاري توليد الفيديو (${Math.round(totalDuration)} ثا)...`
    );

    try {
      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      let audioDest: MediaStreamAudioDestinationNode | null = null;
      if (hasReadyAudio) {
        const ctx = await ensureAudioContext();
        if (ctx) {
          audioDest = ctx.createMediaStreamDestination();
          tracks.push(...audioDest.stream.getAudioTracks());
        }
      }

      const combinedStream = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(combinedStream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stoppedPromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      recorder.start(250);
      if (hasReadyAudio && audioDest) {
        await scheduleVoiceoverPlayback(0, audioDest);
      }

      const startTime = performance.now();
      await new Promise<void>((resolve) => {
        const renderLoop = (nowTime: number) => {
          const sec = (nowTime - startTime) / 1000;
          const clamped = Math.min(totalDuration, sec);
          setElapsedSec(clamped);
          drawFrameOnCanvas(clamped);
          if (sec < totalDuration) {
            requestAnimationFrame(renderLoop);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(renderLoop);
      });

      stopActiveAudio();
      recorder.stop();
      await stoppedPromise;

      const webmBlob = new Blob(chunks, { type: mimeType || 'video/webm' });

      if (format === 'mp4') {
        setExportStatusMsg('جاري تحويل الفيديو إلى MP4 بجودة عالية للنشر في فيسبوك وتيك توك...');
        const convResp = await fetch('/api/promo-video/convert-mp4', {
          method: 'POST',
          headers: { 'Content-Type': 'video/webm' },
          body: webmBlob
        });
        if (convResp.ok) {
          const mp4Blob = await convResp.blob();
          triggerBlobDownload(mp4Blob, `khadam-dz-ad-${Math.round(totalDuration)}s.mp4`);
          setElapsedSec(0);
          setExportStatusMsg('✅ تم حفظ ملف MP4 كامل مع الصوت بنجاح! جاهز مباشرة لإعلانات فيسبوك، تيك توك وريلز.');
          return;
        }
      }

      triggerBlobDownload(webmBlob, `khadam-dz-ad-${Math.round(totalDuration)}s.webm`);
      setElapsedSec(0);
      setExportStatusMsg('✅ تم حفظ الفيديو بنجاح! جاهز للنشر.');
    } catch {
      setExportStatusMsg('تعذر حفظ الفيديو في هذا المتصفح، يمكنك نسخ السكريبت والتصوير مباشرة.');
    } finally {
      stopActiveAudio();
      setIsExportingVideo(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Preset Switcher */}
      <div className="space-y-1.5">
        <div className={`text-xs font-black flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-black'}`}>
          <Sparkles className="w-4 h-4 text-emerald-500" />
          <span>اختر ستايل الفيديو الإعلاني لـ Khadam DZ:</span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {SCRIPT_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isExportingVideo}
                onClick={() => handleSelectPreset(preset)}
                className={`min-h-[46px] p-2.5 rounded-xl border text-right transition cursor-pointer ${
                  active
                    ? preset.isFlagship58s
                      ? 'bg-gradient-to-l from-emerald-600 to-teal-700 text-white border-emerald-500 shadow-sm'
                      : 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : isDark
                    ? 'bg-gray-900 border-gray-700 text-gray-200 hover:bg-gray-800'
                    : 'bg-white border-gray-300 text-black hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-black truncate">{preset.title}</div>
                  {preset.isFlagship58s && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black shrink-0">
                      موصى به ★
                    </span>
                  )}
                </div>
                <div
                  className={`text-[10px] font-bold truncate mt-0.5 ${
                    active ? 'text-emerald-100' : isDark ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  {preset.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Darija Voiceover Synthesis Bar */}
      <div
        className={`p-3 rounded-2xl border space-y-2 ${
          isDark
            ? 'bg-slate-900/90 border-cyan-500/40 text-white'
            : 'bg-cyan-50/80 border-cyan-300 text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-black">
            <Mic className="w-4 h-4 text-cyan-500 shrink-0" />
            <span>التعليق الصوتي بالدارجة الجزائرية (صوت مع الفيديو):</span>
          </div>
          {hasReadyAudio && (
            <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5" />
              الصوت جاهز ومتزامن ✓
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={selectedVoice}
            disabled={isGeneratingAudio || isExportingVideo}
            onChange={(e) => setSelectedVoice(e.target.value)}
            className={`h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
              isDark
                ? 'bg-gray-800 border-gray-700 text-white'
                : 'bg-white border-cyan-300 text-slate-900'
            }`}
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isGeneratingAudio || isExportingVideo}
            onClick={handleGenerateDarijaAudio}
            className="flex-1 min-h-[40px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition"
          >
            {isGeneratingAudio ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري توليد الصوت بالدارجة ({scenes.length} مشاهد)...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>{hasReadyAudio ? 'إعادة توليد الصوت بالدارجة' : 'توليد التعليق الصوتي بالدارجة الآن'}</span>
              </>
            )}
          </button>
        </div>

        {audioErrorMsg && (
          <div className="p-2 rounded-xl bg-red-500/15 border border-red-400/40 text-red-600 dark:text-red-300 text-[11px] font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{audioErrorMsg}</span>
          </div>
        )}
      </div>

      {/* Live 9:16 Phone-Native Video Player + Timeline Scenes */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
        {/* 9:16 Video Column (Native MP4 Player with Sound + Interactive Studio Fallback) */}
        <div className="md:col-span-5 space-y-2.5">
          {/* Player mode toggle */}
          <div className="flex items-center justify-center gap-1.5 max-w-[270px] mx-auto">
            <button
              type="button"
              onClick={() => setPlayerMode('native_mp4')}
              className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-black transition cursor-pointer ${
                playerMode === 'native_mp4'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : isDark
                  ? 'bg-gray-800 text-gray-300'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              📱 مشغل الهاتف (MP4 بالصوت)
            </button>
            <button
              type="button"
              onClick={() => setPlayerMode('canvas_studio')}
              className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-black transition cursor-pointer ${
                playerMode === 'canvas_studio'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : isDark
                  ? 'bg-gray-800 text-gray-300'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              🎨 معاينة الإطارات
            </button>
          </div>

          {playerMode === 'native_mp4' ? (
            <>
              <div className="relative rounded-2xl overflow-hidden border border-gray-300 dark:border-gray-700 bg-black mx-auto max-w-[255px] shadow-md aspect-[9/16] flex items-center justify-center">
                {serverVideoUrl && !isRenderingServerMp4 ? (
                  <video
                    key={serverVideoUrl}
                    src={serverVideoUrl}
                    controls
                    playsInline
                    preload="auto"
                    poster={promoCraftsmenImg}
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <div className="p-4 text-center text-white space-y-2.5">
                    {isRenderingServerMp4 ? (
                      <>
                        <Loader2 className="w-9 h-9 text-emerald-400 animate-spin mx-auto" />
                        <div className="text-xs font-black">
                          جاري تجهيز الفيديو MP4 بالصوت للهاتف...
                        </div>
                        <div className="text-[10px] text-gray-300 font-bold">
                          ثواني قليلة ويشتغل بالصوت والصورة على هاتفك
                        </div>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                        <div className="text-xs font-bold text-amber-200">
                          {serverVideoError || 'اضغط تحديث لتجهيز الفيديو بالصوت'}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5 max-w-[270px] mx-auto">
                {serverDownloadUrl && !isRenderingServerMp4 && (
                  <>
                    <button
                      type="button"
                      disabled={isDownloadingLocal}
                      onClick={handleDownloadLocalBlob}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 transition"
                    >
                      {isDownloadingLocal ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>
                        تحميل الفيديو MP4 بالصوت ({Math.round(serverVideoDuration || totalDuration)}ثا)
                      </span>
                    </button>

                    {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                      <button
                        type="button"
                        onClick={handleShareLocalBlob}
                        className="w-full min-h-[42px] px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>حفظ في المعرض أو مشاركة (فيسبوك / تيك توك)</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  disabled={isRenderingServerMp4}
                  onClick={() => buildPhoneReadyMp4(scenes, selectedVoice)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition"
                >
                  {isRenderingServerMp4 ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isRenderingServerMp4
                      ? 'جاري بناء الفيديو بالصوت...'
                      : 'تحديث الفيديو بعد تعديل الكلام أو الصوت'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl overflow-hidden border border-gray-300 dark:border-gray-700 bg-black mx-auto max-w-[245px] shadow-md">
                <canvas
                  ref={canvasRef}
                  width={720}
                  height={1280}
                  className="w-full h-auto block aspect-[9/16]"
                />
              </div>

              <div className="flex items-center gap-1.5 max-w-[270px] mx-auto">
                <button
                  type="button"
                  disabled={isExportingVideo}
                  onClick={async () => {
                    if (isPlaying) {
                      stopActiveAudio();
                      setIsPlaying(false);
                    } else {
                      const startAt = elapsedSec >= totalDuration - 0.3 ? 0 : elapsedSec;
                      if (startAt === 0) setElapsedSec(0);
                      if (hasReadyAudio) {
                        await scheduleVoiceoverPlayback(startAt);
                      }
                      setIsPlaying(true);
                    }
                  }}
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'إيقاف' : `معاينة (${Math.round(totalDuration)}ثا)`}</span>
                </button>

                <button
                  type="button"
                  disabled={isExportingVideo}
                  onClick={() => handleExportVideo('mp4')}
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isExportingVideo
                      ? `${Math.floor(elapsedSec)}/${Math.round(totalDuration)}ثا`
                      : 'تصدير'}
                  </span>
                </button>
              </div>
            </>
          )}

          {exportStatusMsg && (
            <div
              className={`p-2 rounded-xl border text-[11px] font-bold text-center ${
                isDark
                  ? 'bg-emerald-950/50 border-emerald-700 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              {exportStatusMsg}
            </div>
          )}
        </div>

        {/* Shooting Scenes + Editable Darija Voiceover Lines */}
        <div className="md:col-span-7 space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
          {scenes.map((scene, idx) => {
            const isCurrent = idx === currentSceneIndex && (isPlaying || isExportingVideo);
            const clipDuration = audioClips[scene.id]?.durationSec;
            return (
              <div
                key={scene.id}
                onClick={() => {
                  if (!isPlaying && !isExportingVideo) setElapsedSec(scene.startSec + 0.35);
                }}
                className={`p-2.5 rounded-2xl border space-y-1.5 transition cursor-pointer ${
                  isCurrent
                    ? isDark
                      ? 'bg-emerald-950/60 border-emerald-500 ring-1 ring-emerald-500/40'
                      : 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30'
                    : isDark
                    ? 'bg-gray-900 border-gray-800 hover:bg-gray-800/80'
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-black">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{scene.label}</span>
                  </span>
                  <span className="text-[11px] font-bold opacity-80">
                    {scene.startSec.toFixed(0)}–{scene.endSec.toFixed(0)}ثا
                    {clipDuration ? ` (🎙️ ${clipDuration.toFixed(1)}ثا)` : ''}
                  </span>
                </div>

                <div
                  className={`text-[11px] font-bold flex items-center gap-1 ${
                    isDark ? 'text-gray-300' : 'text-gray-700'
                  }`}
                >
                  <Video className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>{scene.shotDirection}</span>
                </div>

                <div onClick={(e) => e.stopPropagation()} className="space-y-1.5">
                  <textarea
                    rows={2}
                    value={scene.spokenLine}
                    onChange={(e) => handleSceneLineChange(idx, e.target.value)}
                    className={`w-full p-2 rounded-xl border text-xs font-black outline-none resize-none ${
                      isDark
                        ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-gray-300 text-black focus:border-emerald-600'
                    }`}
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isExportingVideo || (Boolean(recordingSceneId) && recordingSceneId !== scene.id)}
                      onClick={() => handleToggleMicRecordScene(scene)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black inline-flex items-center gap-1 cursor-pointer transition disabled:opacity-50 ${
                        recordingSceneId === scene.id
                          ? 'bg-red-600 text-white animate-pulse'
                          : isDark
                          ? 'bg-gray-800 hover:bg-gray-700 text-cyan-300 border border-gray-700'
                          : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300'
                      }`}
                    >
                      <Mic className="w-3 h-3" />
                      <span>
                        {recordingSceneId === scene.id
                          ? 'إيقاف التسجيل وحفظه'
                          : clipDuration
                          ? 'إعادة التسجيل بصوتك'
                          : 'سجّل هذا المشهد بصوتك'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleCopyScript}
            className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition"
          >
            {copiedScript ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>تم نسخ السكريبت كامل بالدارجة ✓</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-amber-400" />
                <span>نسخ السكريبت كامل ({Math.round(totalDuration)} ثانية)</span>
              </>
            )}
          </button>

          <div
            className={`p-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-2 ${
              isDark
                ? 'bg-gray-900 border-gray-800 text-gray-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              المشهد الحالي: {currentScene.label} — «{currentScene.spokenLine}»
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
