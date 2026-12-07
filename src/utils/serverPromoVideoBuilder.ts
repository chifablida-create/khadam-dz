import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { GoogleGenAI } from '@google/genai';

export interface PromoSceneInput {
  id: string;
  label: string;
  spokenLine: string;
  renderType?: string;
  startSec?: number;
  endSec?: number;
  highlightWords?: string[];
}

export interface RenderedPromoResult {
  jobId: string;
  filePath: string;
  durationSec: number;
  cached: boolean;
}

const CACHE_DIR = '/tmp/khadam_video_cache';

function execFilePromise(cmd: string, args: string[], timeoutMs = 120000): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(`${cmd} failed: ${stderr || err.message}`));
      } else {
        resolve({ stdout: stdout || '', stderr: stderr || '' });
      }
    });
  });
}

async function getMediaDurationSec(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFilePromise('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath
    ]);
    const val = parseFloat(stdout.trim());
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function splitArabicIntoTtsChunks(text: string, maxChars = 155): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  const sentences = clean.split(/(?<=[.!؟،…:])\s+/);
  let current = '';

  for (const part of sentences) {
    if ((current ? `${current} ${part}` : part).length <= maxChars) {
      current = current ? `${current} ${part}` : part;
    } else {
      if (current) {
        chunks.push(current);
        current = '';
      }
      if (part.length <= maxChars) {
        current = part;
      } else {
        const words = part.split(' ');
        for (const w of words) {
          if ((current ? `${current} ${w}` : w).length <= maxChars) {
            current = current ? `${current} ${w}` : w;
          } else {
            if (current) chunks.push(current);
            current = w;
          }
        }
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeViaGoogleTranslateTts(
  text: string,
  outWavPath: string,
  workDir: string,
  idx: number
): Promise<number> {
  const chunks = splitArabicIntoTtsChunks(text, 155);
  if (chunks.length === 0) {
    // Generate 2s silent wav fallback
    await execFilePromise('ffmpeg', [
      '-y',
      '-f',
      'lavfi',
      '-i',
      'anullsrc=r=44100:cl=stereo',
      '-t',
      '2',
      outWavPath
    ]);
    return 2;
  }

  const chunkFiles: string[] = [];
  for (let c = 0; c < chunks.length; c++) {
    const chunkText = chunks[c];
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
      chunkText
    )}&tl=ar&client=tw-ob`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        Referer: 'https://translate.google.com/'
      }
    });
    if (!resp.ok) {
      throw new Error(`Google TTS HTTP ${resp.status}`);
    }
    const arrBuf = await resp.arrayBuffer();
    const buf = Buffer.from(arrBuf);
    if (buf.length < 256) {
      throw new Error('Empty Google TTS audio chunk');
    }
    const mp3File = path.join(workDir, `tts_${idx}_${c}.mp3`);
    fs.writeFileSync(mp3File, buf);
    chunkFiles.push(mp3File);
  }

  if (chunkFiles.length === 1) {
    await execFilePromise('ffmpeg', [
      '-y',
      '-i',
      chunkFiles[0],
      '-af',
      'atempo=1.08,aresample=44100,volume=1.35',
      '-ar',
      '44100',
      '-ac',
      '2',
      outWavPath
    ]);
  } else {
    const listFile = path.join(workDir, `tts_${idx}_list.txt`);
    fs.writeFileSync(
      listFile,
      chunkFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'),
      'utf-8'
    );
    await execFilePromise('ffmpeg', [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listFile,
      '-af',
      'atempo=1.08,aresample=44100,volume=1.35',
      '-ar',
      '44100',
      '-ac',
      '2',
      outWavPath
    ]);
  }

  return await getMediaDurationSec(outWavPath);
}

export async function synthesizeSceneVoiceoverWav(params: {
  text: string;
  outWavPath: string;
  workDir: string;
  idx: number;
  voiceName?: string;
}): Promise<{ durationSec: number; source: 'gemini' | 'google_ar_tts' }> {
  const { text, outWavPath, workDir, idx, voiceName = 'Charon' } = params;
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      const ttsResp = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style:
                    'Natural, warm, enthusiastic Algerian Arabic (Darija) commercial voiceover narrator, clear pronunciation'
                }
              } as any
            ]
          }
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName }
            }
          }
        }
      });

      const base64Audio = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const rawWav = path.join(workDir, `gem_${idx}.wav`);
        fs.writeFileSync(rawWav, Buffer.from(base64Audio, 'base64'));
        await execFilePromise('ffmpeg', [
          '-y',
          '-i',
          rawWav,
          '-af',
          'aresample=44100,volume=1.35',
          '-ar',
          '44100',
          '-ac',
          '2',
          outWavPath
        ]);
        const dur = await getMediaDurationSec(outWavPath);
        if (dur > 0.2) {
          return { durationSec: dur, source: 'gemini' };
        }
      }
    } catch {
      // Fallback transparently to reliable Arabic TTS
    }
  }

  const dur = await synthesizeViaGoogleTranslateTts(text, outWavPath, workDir, idx);
  return { durationSec: dur, source: 'google_ar_tts' };
}

function formatAssTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const wholeS = Math.floor(rem);
  const cs = Math.floor((rem - wholeS) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(wholeS).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeAssText(txt: string): string {
  return txt.replace(/\r?\n/g, '\\N').replace(/\{/g, '(').replace(/\}/g, ')');
}

function wrapWordsForAss(text: string, wordsPerLine = 5): string[] {
  const words = text.trim().split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerLine) {
    chunks.push(words.slice(i, i + wordsPerLine).join(' '));
  }
  return chunks;
}

function buildOverlayAssScript(
  timeline: Array<PromoSceneInput & { start: number; end: number }>,
  appUrl: string,
  totalSec: number
): string {
  const cleanHost = appUrl.replace(/^https?:\/\//, '');
  const lines: string[] = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 720',
    'PlayResY: 1280',
    'WrapStyle: 2',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: Header,Noto Sans Arabic,34,&H00FFFFFF,&H00FFFF00,&H000F172A,&H90000000,-1,0,0,0,100,100,0,0,1,3,1,8,30,30,36,1',
    'Style: Footer,Noto Sans Arabic,28,&H0024BFFF,&H00FFFFFF,&H000F172A,&H90000000,-1,0,0,0,100,100,0,0,1,3,1,2,30,30,36,1',
    'Style: Caption,Noto Sans Arabic,46,&H00FFFFFF,&H00FFFF00,&H000A0A0F,&HA0000000,-1,0,0,0,100,100,0,0,1,5,2,2,42,42,145,1',
    'Style: CardTitle,Noto Sans Arabic,32,&H00FFFFFF,&H00FFFFFF,&H000F172A,&H80000000,-1,0,0,0,100,100,0,0,1,2,1,5,30,30,30,1',
    'Style: CardDark,Noto Sans Arabic,28,&H000F172A,&H000F172A,&H00FFFFFF,&H00FFFFFF,-1,0,0,0,100,100,0,0,1,0,0,5,30,30,30,1',
    'Style: Badge,Noto Sans Arabic,28,&H00FFFFFF,&H00FFFFFF,&H00064E3B,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,5,30,30,30,1',
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
  ];

  // Top Header & Bottom URL persistent overlays
  lines.push(
    `Dialogue: 5,0:00:00.00,${formatAssTime(totalSec)},Header,,0,0,0,,{\\c&H0081B910&}خدّام ديزاد  {\\c&H00FFFFFF&}Khadam DZ  ·  58 ولاية`
  );
  lines.push(
    `Dialogue: 5,0:00:00.00,${formatAssTime(totalSec)},Footer,,0,0,0,,${escapeAssText(cleanHost)}`
  );

  // Per-scene interactive UI cards + kinetic subtitles
  for (let i = 0; i < timeline.length; i++) {
    const sc = timeline[i];
    const st = formatAssTime(sc.start);
    const en = formatAssTime(sc.end);
    const dur = Math.max(1, sc.end - sc.start);
    const rt = sc.renderType || (i === 0 ? 'hook_problem' : i === 1 ? 'app_feed_scroll' : i === 2 ? 'request_detail_circle' : i === 3 ? 'add_request_form' : i === 4 ? 'craftsman_profile' : 'all_crafts_outro');

    if (rt === 'hook_problem') {
      // Problem hook urgent boxes
      lines.push(
        `Dialogue: 2,${st},${en},Badge,,0,0,0,,{\\pos(360,235)\\fad(200,150)\\c&H004444EF&}ماشينة لافي طاحت أون بان؟`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + Math.min(1.2, dur * 0.2))},${en},Badge,,0,0,0,,{\\pos(360,305)\\fad(200,150)\\c&H00D4B606&}فريغو · روبيني · تريسيتي؟`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + Math.min(2.4, dur * 0.4))},${en},Badge,,0,0,0,,{\\pos(360,375)\\fad(200,150)\\c&H000BE5F5&}كيفاش تلقى حرفي ثقة ضرك؟`
      );
    } else if (rt === 'app_feed_scroll') {
      // Scrolling phone UI request cards
      lines.push(
        `Dialogue: 1,${st},${en},CardTitle,,0,0,0,,{\\pos(360,155)\\p1\\c&H00FFFFFF&\\1a&H12&\\bord4\\3c&H00699605&}m 0 0 l 600 0 l 600 660 l 0 660{\\p0}`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardTitle,,0,0,0,,{\\pos(360,190)\\c&H00FFFFFF&\\bord3\\3c&H00699605&}طلبات الزبائن المباشرة · Khadam DZ`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\move(360,360,360,290,0,${Math.round(dur * 800)})\\fad(200,150)}تصليح ماشينة لافي · 16 الجزائر (2 عروض)`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\move(360,470,360,400,0,${Math.round(dur * 800)})\\fad(200,150)}تركيب وصيانة مكيف · 09 البليدة (3 عروض)`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\move(360,580,360,510,0,${Math.round(dur * 800)})\\fad(200,150)}تسرب ماء في المطبخ · 31 وهران (حرفي قريب)`
      );
      lines.push(
        `Dialogue: 3,${st},${en},Badge,,0,0,0,,{\\pos(360,720)\\c&H0081B910&}+ أضف طلبك مجاناً في ثواني`
      );
    } else if (rt === 'request_detail_circle') {
      // Open request card + Red hand-drawn highlight on "منذ دقيقتين" + replies
      lines.push(
        `Dialogue: 1,${st},${en},CardTitle,,0,0,0,,{\\pos(360,155)\\p1\\c&H00FFFFFF&\\1a&H10&\\bord4\\3c&H0081B910&}m 0 0 l 600 0 l 600 660 l 0 660{\\p0}`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\pos(360,220)\\c&H00059669&}منذ دقيقتين  ·  الجزائر العاصمة`
      );
      // Red oval circle around "منذ دقيقتين"
      lines.push(
        `Dialogue: 4,${formatAssTime(sc.start + 0.8)},${en},CardTitle,,0,0,0,,{\\pos(495,215)\\p1\\1a&HFF&\\bord6\\3c&H004444EF&\\fad(150,100)}m -95 0 b -95 -32 95 -32 95 0 b 95 32 -95 32 -95 0{\\p0}`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\pos(360,310)}طلب تصليح ماشينة لافي في الدار`
      );
      lines.push(
        `Dialogue: 3,${formatAssTime(sc.start + 1.5)},${en},Badge,,0,0,0,,{\\pos(360,440)\\fad(250,100)\\c&H0081B910&}عيطولو حرفيين وتفاهم مع واحد ضرك ✓`
      );
      lines.push(
        `Dialogue: 3,${formatAssTime(sc.start + 2.5)},${en},CardDark,,0,0,0,,{\\pos(360,550)\\fad(250,100)\\c&H00047857&}كريم مصلح أجهزة ★ 4.9  —  متوجه الآن!`
      );
    } else if (rt === 'add_request_form') {
      // Form filling + blue arrow pointing at "نشر الطلب"
      lines.push(
        `Dialogue: 1,${st},${en},CardTitle,,0,0,0,,{\\pos(360,155)\\p1\\c&H00FFFFFF&\\1a&H10&\\bord4\\3c&H00F6823B&}m 0 0 l 600 0 l 600 660 l 0 660{\\p0}`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\pos(360,215)\\c&H00C78402&}+ أضف طلبك مجاناً`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + 0.5)},${en},CardDark,,0,0,0,,{\\pos(360,300)}الحرفة: تصليح الأجهزة / بلومبي`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + 1.2)},${en},CardDark,,0,0,0,,{\\pos(360,375)}العطب: نحتاج مصلح ماشينة لافي عاجل`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + 1.9)},${en},CardDark,,0,0,0,,{\\pos(360,450)}الولاية: 16 الجزائر · باب الزوار`
      );
      lines.push(
        `Dialogue: 3,${formatAssTime(sc.start + 2.4)},${en},Badge,,0,0,0,,{\\pos(360,640)\\c&H0081B910&}نشر الطلب مجاناً ✓`
      );
      // Animated Blue Pointer Arrow pointing down at Publish button
      lines.push(
        `Dialogue: 4,${formatAssTime(sc.start + 2.2)},${en},CardTitle,,0,0,0,,{\\move(250,530,280,585,0,1200)\\p1\\c&H00F6823B&\\3c&H00FFFFFF&\\bord3}m -12 -45 l 12 -45 l 12 10 l 32 10 l 0 42 l -32 10 l -12 10{\\p0}`
      );
    } else if (rt === 'craftsman_profile') {
      // Craftsman profile & 5 star reviews
      lines.push(
        `Dialogue: 1,${st},${en},CardTitle,,0,0,0,,{\\pos(360,155)\\p1\\c&H00FFFFFF&\\1a&H10&\\bord4\\3c&H000BB9F5&}m 0 0 l 600 0 l 600 660 l 0 660{\\p0}`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\pos(360,220)}محمد · حرفي معتمد بخبرة 9 سنوات ✓`
      );
      lines.push(
        `Dialogue: 2,${st},${en},CardDark,,0,0,0,,{\\pos(360,295)\\c&H000BB9F5&}★★★★★  4.9  (34 تقييم حقيقي)`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + 1.2)},${en},CardDark,,0,0,0,,{\\pos(360,420)\\fad(250,100)}أمير (حيدرة): جا فـ 25 دقيقة وخدمة نقية!`
      );
      lines.push(
        `Dialogue: 2,${formatAssTime(sc.start + 2.4)},${en},CardDark,,0,0,0,,{\\pos(360,520)\\fad(250,100)}سارة (باب الزوار): سعر معقول وإتقان كبير`
      );
    } else if (rt === 'all_crafts_outro') {
      const mid = sc.start + dur * 0.58;
      const midStr = formatAssTime(mid);
      lines.push(
        `Dialogue: 2,${st},${midStr},Badge,,0,0,0,,{\\pos(360,240)\\c&H00FFFFFF&}أكثر من 90 حرفة في 58 ولاية`
      );
      lines.push(
        `Dialogue: 2,${st},${midStr},Badge,,0,0,0,,{\\pos(360,335)\\c&H00FFFF00&}بلومبي  ·  كهربائي  ·  صباغ`
      );
      lines.push(
        `Dialogue: 2,${st},${midStr},Badge,,0,0,0,,{\\pos(360,425)\\c&H006EE7B7&}نجار  ·  تبريد وتكييف  ·  بنّاء`
      );
      lines.push(
        `Dialogue: 3,${midStr},${en},CardTitle,,0,0,0,,{\\pos(360,310)\\fad(250,100)\\fs52\\c&H0081B910&}خدّام ديزاد · Khadam DZ`
      );
      lines.push(
        `Dialogue: 3,${midStr},${en},Badge,,0,0,0,,{\\pos(360,420)\\fad(250,100)\\c&H0024BFFF&}سجّل واطلب حرفيك ضرك باطل ✓`
      );
    } else {
      // Generic 15s scene label badge
      lines.push(
        `Dialogue: 2,${st},${en},Badge,,0,0,0,,{\\pos(360,235)\\fad(200,150)\\c&H0081B910&}${escapeAssText(sc.label)}`
      );
    }

    // Kinetic rhythmic Arabic Darija captions at bottom-center (split into 6-word chunks)
    const captionChunks = wrapWordsForAss(sc.spokenLine, 6);
    const chunkDur = dur / Math.max(1, captionChunks.length);
    captionChunks.forEach((chunkText, cIdx) => {
      const cStart = sc.start + cIdx * chunkDur;
      const cEnd = cIdx === captionChunks.length - 1 ? sc.end : sc.start + (cIdx + 1) * chunkDur;
      const useCyan = cIdx % 2 === 1;
      const styledText = useCyan
        ? `{\\c&H00FFFF22&\\fad(120,80)}${escapeAssText(chunkText)}`
        : `{\\c&H00FFFFFF&\\fad(120,80)}${escapeAssText(chunkText)}`;
      lines.push(
        `Dialogue: 6,${formatAssTime(cStart)},${formatAssTime(cEnd)},Caption,,0,0,0,,${styledText}`
      );
    });
  }

  return lines.join('\n');
}

export async function renderKhadamPromoMp4(options: {
  scenes: PromoSceneInput[];
  appUrl: string;
  rootDir: string;
  voiceName?: string;
  customAudioMap?: Record<string, string>;
}): Promise<RenderedPromoResult> {
  const { scenes, appUrl, rootDir, voiceName = 'master_ref', customAudioMap = {} } = options;

  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }

  const normalizedScenes = scenes.slice(0, 8).map((s, idx) => ({
    id: String(s.id || `sc_${idx}`),
    label: String(s.label || `مشهد ${idx + 1}`),
    spokenLine: String(s.spokenLine || '').trim(),
    renderType: s.renderType,
    startSec: typeof s.startSec === 'number' ? s.startSec : undefined,
    endSec: typeof s.endSec === 'number' ? s.endSec : undefined,
    highlightWords: s.highlightWords || []
  }));

  const hashPayload = JSON.stringify({
    v: '3_master_human_voice',
    normalizedScenes,
    appUrl,
    voiceName,
    customKeys: Object.keys(customAudioMap).map((k) => `${k}:${(customAudioMap[k] || '').length}`)
  });
  const jobId = crypto.createHash('sha1').update(hashPayload).digest('hex').slice(0, 16);
  const finalMp4Path = path.join(CACHE_DIR, `${jobId}.mp4`);

  if (fs.existsSync(finalMp4Path) && fs.statSync(finalMp4Path).size > 20000) {
    const dur = await getMediaDurationSec(finalMp4Path);
    return { jobId, filePath: finalMp4Path, durationSec: dur || 57.4, cached: true };
  }

  const workDir = `/tmp/khadam_render_${jobId}_${Date.now()}`;
  fs.mkdirSync(workDir, { recursive: true });

  try {
    const masterVoiceMp3 = path.join(rootDir, 'public/promo/khadam_master_voice.mp3');
    const useMasterHumanTrack =
      voiceName === 'master_ref' &&
      fs.existsSync(masterVoiceMp3) &&
      Object.keys(customAudioMap).length === 0;

    let timeline: Array<PromoSceneInput & { start: number; end: number; wavPath: string }> = [];
    let totalSec = 57.42;
    const fullAudioPath = path.join(workDir, 'full_audio.wav');

    if (useMasterHumanTrack) {
      const masterDur = (await getMediaDurationSec(masterVoiceMp3)) || 57.42;
      totalSec = Number(masterDur.toFixed(2));
      await execFilePromise('ffmpeg', [
        '-y',
        '-i',
        masterVoiceMp3,
        '-af',
        'aresample=44100,volume=1.15',
        '-ar',
        '44100',
        '-ac',
        '2',
        fullAudioPath
      ]);

      const defaultHumanSplits = [0, 8.6, 18.4, 29.2, 40.2, 48.8, totalSec];
      timeline = normalizedScenes.map((sc, idx) => {
        const hasExplicit =
          typeof sc.startSec === 'number' &&
          typeof sc.endSec === 'number' &&
          sc.endSec > sc.startSec;
        const st = hasExplicit
          ? sc.startSec!
          : defaultHumanSplits[idx] ?? Number(((idx * totalSec) / normalizedScenes.length).toFixed(2));
        const en =
          idx === normalizedScenes.length - 1
            ? totalSec
            : hasExplicit
            ? Math.min(totalSec, sc.endSec!)
            : defaultHumanSplits[idx + 1] ?? Number((((idx + 1) * totalSec) / normalizedScenes.length).toFixed(2));
        return {
          ...sc,
          start: Number(st.toFixed(2)),
          end: Number(Math.max(st + 1, en).toFixed(2)),
          wavPath: fullAudioPath
        };
      });
    } else {
      // 1. Synthesize or decode voiceover for all scenes in parallel (~1.5s)
      const voiceResults = await Promise.all(
        normalizedScenes.map(async (sc, i) => {
          const wavPath = path.join(workDir, `voice_${i}.wav`);
          let voiceDur = 0;

          if (customAudioMap[sc.id]) {
            const rawIn = path.join(workDir, `custom_${i}.bin`);
            const b64Clean = customAudioMap[sc.id].replace(/^data:audio\/[^;]+;base64,/, '');
            fs.writeFileSync(rawIn, Buffer.from(b64Clean, 'base64'));
            await execFilePromise('ffmpeg', [
              '-y',
              '-i',
              rawIn,
              '-af',
              'aresample=44100,volume=1.35',
              '-ar',
              '44100',
              '-ac',
              '2',
              wavPath
            ]);
            voiceDur = await getMediaDurationSec(wavPath);
          } else {
            const res = await synthesizeSceneVoiceoverWav({
              text: sc.spokenLine,
              outWavPath: wavPath,
              workDir,
              idx: i,
              voiceName
            });
            voiceDur = res.durationSec;
          }
          return { sc, wavPath, voiceDur };
        })
      );

      let cursor = 0;
      for (const item of voiceResults) {
        const sceneDur = Math.max(3.6, Number((item.voiceDur + 0.7).toFixed(2)));
        timeline.push({
          ...item.sc,
          start: Number(cursor.toFixed(2)),
          end: Number((cursor + sceneDur).toFixed(2)),
          wavPath: item.wavPath
        });
        cursor += sceneDur;
      }

      totalSec = Math.max(5, Number(cursor.toFixed(2)));

      // 2. Mix all voice clips at exact offsets + soft warm background chord bed
      const audioInputs: string[] = [];
      const filterParts: string[] = [];

      audioInputs.push(
        '-f',
        'lavfi',
        '-t',
        String(totalSec),
        '-i',
        `aevalsrc=0.04*sin(2*PI*220*t)+0.03*sin(2*PI*277.18*t)+0.025*sin(2*PI*329.63*t):s=44100:c=stereo`
      );
      filterParts.push(`[0:a]lowpass=f=600,volume=0.35[bg]`);

      const mixLabels = ['[bg]'];
      timeline.forEach((sc, idx) => {
        audioInputs.push('-i', sc.wavPath);
        const inputIdx = idx + 1;
        const delayMs = Math.max(0, Math.round((sc.start + 0.2) * 1000));
        filterParts.push(`[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=1.45[v${idx}]`);
        mixLabels.push(`[v${idx}]`);
      });

      filterParts.push(
        `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0,dynaudnorm=f=150:g=15[aout]`
      );

      await execFilePromise('ffmpeg', [
        '-y',
        ...audioInputs,
        '-filter_complex',
        filterParts.join(';'),
        '-map',
        '[aout]',
        '-t',
        String(totalSec),
        '-ar',
        '44100',
        '-ac',
        '2',
        fullAudioPath
      ]);
    }

    // 3. Pre-scale real Khadam DZ promo images once to 720x1280 darkened JPEGs
    const aadlImg = path.join(rootDir, 'public/promo/khadam-aadl.jpg');
    const craftsmenImg = path.join(rootDir, 'public/promo/khadam-craftsmen.jpg');
    const trustImg = path.join(rootDir, 'public/promo/khadam-trust.jpg');
    const fallbackImg = fs.existsSync(craftsmenImg) ? craftsmenImg : aadlImg;

    const photoList = [
      fs.existsSync(aadlImg) ? aadlImg : fallbackImg,
      fs.existsSync(craftsmenImg) ? craftsmenImg : fallbackImg,
      fs.existsSync(trustImg) ? trustImg : fallbackImg,
      fs.existsSync(aadlImg) ? aadlImg : fallbackImg,
      fs.existsSync(craftsmenImg) ? craftsmenImg : fallbackImg,
      fs.existsSync(trustImg) ? trustImg : fallbackImg
    ];

    const scaledJpgs = await Promise.all(
      timeline.map(async (_sc, i) => {
        const srcImg = photoList[i % photoList.length];
        const outJpg = path.join(workDir, `bg_${i}.jpg`);
        await execFilePromise('ffmpeg', [
          '-y',
          '-i',
          srcImg,
          '-vf',
          'scale=780:1386:force_original_aspect_ratio=increase,crop=720:1280,eq=brightness=-0.18:contrast=1.08',
          outJpg
        ]);
        return outJpg;
      })
    );

    const concatImgLines: string[] = [];
    timeline.forEach((sc, i) => {
      const segDur = Math.max(1, sc.end - sc.start);
      concatImgLines.push(`file '${scaledJpgs[i].replace(/'/g, "'\\''")}'`);
      concatImgLines.push(`duration ${segDur.toFixed(2)}`);
    });
    if (scaledJpgs.length > 0) {
      concatImgLines.push(`file '${scaledJpgs[scaledJpgs.length - 1].replace(/'/g, "'\\''")}'`);
    }
    const concatListPath = path.join(workDir, 'images.txt');
    fs.writeFileSync(concatListPath, concatImgLines.join('\n'), 'utf-8');

    // 4. Single-pass burn Arabic ASS UI + Kinetic Subtitles + Mux Universal Phone H.264 Baseline + AAC
    const assPath = path.join(workDir, 'overlay.ass');
    fs.writeFileSync(assPath, buildOverlayAssScript(timeline, appUrl, totalSec), 'utf-8');

    const tmpFinalPath = path.join(workDir, 'final.mp4');
    await execFilePromise('ffmpeg', [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatListPath,
      '-i',
      fullAudioPath,
      '-vf',
      `fps=24,ass=${assPath},format=yuv420p`,
      '-c:v',
      'libx264',
      '-profile:v',
      'baseline',
      '-level',
      '3.1',
      '-preset',
      'ultrafast',
      '-crf',
      '23',
      '-c:a',
      'aac',
      '-ar',
      '44100',
      '-ac',
      '2',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      '-shortest',
      tmpFinalPath
    ]);

    fs.copyFileSync(tmpFinalPath, finalMp4Path);
    return {
      jobId,
      filePath: finalMp4Path,
      durationSec: totalSec,
      cached: false
    };
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {}
  }
}
