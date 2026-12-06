// Recording a verse on the phone and playing recordings.
// Recordings are kept small so each fits in one database document.

export const MAX_RECORD_SECONDS = 90;
export const MAX_AUDIO_BYTES = 650 * 1024;

function pickMime() {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus'];
  try {
    for (const m of options) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  } catch (e) {
    /* fall through */
  }
  return '';
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function canRecord() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

/** Start recording; returns { stop(): Promise<{mime,data,seconds}> , cancel() }. */
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
  const chunks = [];
  const started = Date.now();
  rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
  rec.start(250);
  let finished = null;
  const done = new Promise((resolve) => {
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
      const data = await blobToDataUrl(blob);
      resolve({ mime: blob.type, data, seconds: Math.round((Date.now() - started) / 100) / 10, bytes: blob.size });
    };
  });
  const timer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), MAX_RECORD_SECONDS * 1000);
  return {
    stop() {
      clearTimeout(timer);
      if (rec.state !== 'inactive') rec.stop();
      finished = finished || done;
      return finished;
    },
    cancel() {
      clearTimeout(timer);
      try {
        rec.state !== 'inactive' && rec.stop();
      } catch (e) {
        /* ignore */
      }
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}

/** Read an audio file chosen from the phone. */
export async function readAudioFile(file) {
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error(`That recording is too big (${Math.round(file.size / 1024)} KB). Please keep it under 650 KB, about one minute.`);
  }
  const data = await blobToDataUrl(file);
  const seconds = await new Promise((resolve) => {
    try {
      const a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? Math.round(a.duration * 10) / 10 : 0);
      a.onerror = () => resolve(0);
      a.src = data;
    } catch (e) {
      resolve(0);
    }
  });
  return { mime: file.type || 'audio/mpeg', data, seconds, bytes: file.size };
}

/** Play a recording; returns a promise that ends when it finishes, plus stop(). */
export function playRecording(data) {
  const a = new Audio(data);
  const ended = new Promise((resolve) => {
    a.onended = () => resolve(true);
    a.onerror = () => resolve(false);
  });
  const started = a.play().catch(() => false);
  return { audio: a, started, ended, stop: () => { try { a.pause(); } catch (e) { /* ignore */ } } };
}
