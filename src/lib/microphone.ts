export type MicSupport = {
  supported: boolean;
  secureContext: boolean;
  reason?: string;
};

export type MicErrorCode =
  | "not_supported"
  | "not_secure"
  | "permission_denied"
  | "no_device"
  | "unknown";

export class MicrophoneError extends Error {
  code: MicErrorCode;

  constructor(code: MicErrorCode, message: string) {
    super(message);
    this.name = "MicrophoneError";
    this.code = code;
  }
}

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/wav",
];

export function checkMicrophoneSupport(): MicSupport {
  if (typeof window === "undefined") {
    return { supported: false, secureContext: false, reason: "Tarayıcı ortamı gerekli" };
  }

  const secureContext =
    window.isSecureContext ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  if (!secureContext) {
    return {
      supported: false,
      secureContext: false,
      reason: "Mikrofon için HTTPS veya localhost gerekli.",
    };
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      supported: false,
      secureContext: true,
      reason: "Tarayıcınız mikrofon kaydını desteklemiyor.",
    };
  }

  return { supported: true, secureContext: true };
}

export function getSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const type of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

export async function requestMicrophoneStream(): Promise<MediaStream> {
  const support = checkMicrophoneSupport();
  if (!support.supported) {
    throw new MicrophoneError(
      support.secureContext ? "not_supported" : "not_secure",
      support.reason ?? "Mikrofon kullanılamıyor",
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch (err) {
    const domErr = err as DOMException;
    if (domErr.name === "NotAllowedError" || domErr.name === "PermissionDeniedError") {
      throw new MicrophoneError(
        "permission_denied",
        "Mikrofon izni reddedildi. Adres çubuğundaki kilit simgesinden mikrofona izin verin.",
      );
    }
    if (domErr.name === "NotFoundError" || domErr.name === "DevicesNotFoundError") {
      throw new MicrophoneError("no_device", "Mikrofon bulunamadı. Bir mikrofon bağlayın.");
    }
    throw new MicrophoneError(
      "unknown",
      domErr.message || "Mikrofon açılamadı. Tarayıcı izinlerini kontrol edin.",
    );
  }
}

export function createMediaRecorder(stream: MediaStream): MediaRecorder {
  const mimeType = getSupportedMimeType();
  return mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
}

export async function probeMicrophonePermission(): Promise<"granted" | "prompt" | "denied" | "unknown"> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return "unknown";
  }
  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state;
  } catch {
    return "unknown";
  }
}
