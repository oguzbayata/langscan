export type AudioMetrics = {
  averageVolume: number;
  peakVolume: number;
  silenceRatio: number;
  sampleCount: number;
};

export type SpeechMetricsCapture = {
  stop: () => AudioMetrics;
};

export function startSpeechMetrics(stream: MediaStream): SpeechMetricsCapture {
  const samples: number[] = [];
  let analyser: AnalyserNode | null = null;
  let audioContext: AudioContext | null = null;
  let intervalId: ReturnType<typeof setInterval> | null = null;

  try {
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    const buffer = new Uint8Array(analyser.fftSize);
    intervalId = setInterval(() => {
      if (!analyser) return;
      analyser.getByteTimeDomainData(buffer);
      let sum = 0;
      for (const value of buffer) {
        sum += Math.abs(value - 128);
      }
      samples.push(sum / buffer.length);
    }, 100);
  } catch {
    // Metrics are optional — analysis still works without them.
  }

  return {
    stop() {
      if (intervalId) clearInterval(intervalId);
      void audioContext?.close();

      if (samples.length === 0) {
        return { averageVolume: 0, peakVolume: 0, silenceRatio: 0, sampleCount: 0 };
      }

      const averageVolume =
        Math.round((samples.reduce((a, b) => a + b, 0) / samples.length) * 10) / 10;
      const peakVolume = Math.round(Math.max(...samples) * 10) / 10;
      const silenceThreshold = averageVolume * 0.35;
      const silentSamples = samples.filter((s) => s < silenceThreshold).length;
      const silenceRatio = Math.round((silentSamples / samples.length) * 100) / 100;

      return {
        averageVolume,
        peakVolume,
        silenceRatio,
        sampleCount: samples.length,
      };
    },
  };
}

export function computeSpeechRate(transcript: string, durationSec: number): number {
  const words = transcript.trim().split(/\s+/).filter(Boolean).length;
  if (!words || durationSec <= 0) return 0;
  return Math.round((words / durationSec) * 60);
}
