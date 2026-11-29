"use client";

import type {
  FaceDetector as FaceDetectorType,
  HandLandmarker as HandLandmarkerType,
  ImageEmbedder as ImageEmbedderType,
} from "@mediapipe/tasks-vision";

export interface MediaPipePersonResult {
  facesCount: number;
  handsCount: number;
  hasPersonOrHand: boolean;
  durationMs: number;
}

const LOCAL_WASM_BASE = "/mediapipe/wasm";

const MODEL_PATHS = {
  face: {
    local: "/mediapipe/models/blaze_face_short_range.tflite",
    remote:
      "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
  },
  hand: {
    local: "/mediapipe/models/hand_landmarker.task",
    remote:
      "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  },
  embedder: {
    local: "/mediapipe/models/mobilenet_v3_small.tflite",
    remote:
      "https://storage.googleapis.com/mediapipe-models/image_embedder/mobilenet_v3_small/float32/1/mobilenet_v3_small.tflite",
  },
} as const;

type VisionFileset = Awaited<
  ReturnType<(typeof import("@mediapipe/tasks-vision"))["FilesetResolver"]["forVisionTasks"]>
>;

let visionModulePromise: Promise<typeof import("@mediapipe/tasks-vision")> | null = null;
let filesetPromise: Promise<VisionFileset> | null = null;
let faceDetectorPromise: Promise<FaceDetectorType> | null = null;
let handLandmarkerPromise: Promise<HandLandmarkerType> | null = null;
let imageEmbedderPromise: Promise<ImageEmbedderType> | null = null;

async function getVisionModule() {
  if (!visionModulePromise) {
    visionModulePromise = import("@mediapipe/tasks-vision");
  }
  return visionModulePromise;
}

async function getFileset(): Promise<VisionFileset> {
  if (!filesetPromise) {
    filesetPromise = (async () => {
      const { FilesetResolver } = await getVisionModule();
      return FilesetResolver.forVisionTasks(LOCAL_WASM_BASE);
    })();
  }
  return filesetPromise;
}

async function resolveModelAssetPath(kind: keyof typeof MODEL_PATHS): Promise<string> {
  const { local, remote } = MODEL_PATHS[kind];
  try {
    const head = await fetch(local, { method: "HEAD" });
    if (head.ok) return local;
  } catch {
    /* Fall back to remote Google MediaPipe bucket when local model is absent. */
  }
  return remote;
}

async function getFaceDetector(): Promise<FaceDetectorType> {
  if (!faceDetectorPromise) {
    faceDetectorPromise = (async () => {
      const [{ FaceDetector }, fileset, modelAssetPath] = await Promise.all([
        getVisionModule(),
        getFileset(),
        resolveModelAssetPath("face"),
      ]);
      return FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.45,
      });
    })().catch((err) => {
      faceDetectorPromise = null;
      throw err;
    });
  }
  return faceDetectorPromise;
}

async function getHandLandmarker(): Promise<HandLandmarkerType> {
  if (!handLandmarkerPromise) {
    handLandmarkerPromise = (async () => {
      const [{ HandLandmarker }, fileset, modelAssetPath] = await Promise.all([
        getVisionModule(),
        getFileset(),
        resolveModelAssetPath("hand"),
      ]);
      return HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath },
        runningMode: "IMAGE",
        numHands: 4,
        minHandDetectionConfidence: 0.4,
      });
    })().catch((err) => {
      handLandmarkerPromise = null;
      throw err;
    });
  }
  return handLandmarkerPromise;
}

async function getImageEmbedder(): Promise<ImageEmbedderType> {
  if (!imageEmbedderPromise) {
    imageEmbedderPromise = (async () => {
      const [{ ImageEmbedder }, fileset, modelAssetPath] = await Promise.all([
        getVisionModule(),
        getFileset(),
        resolveModelAssetPath("embedder"),
      ]);
      return ImageEmbedder.createFromOptions(fileset, {
        baseOptions: { modelAssetPath },
        runningMode: "IMAGE",
        l2Normalize: true,
      });
    })().catch((err) => {
      imageEmbedderPromise = null;
      throw err;
    });
  }
  return imageEmbedderPromise;
}

async function decodeToCanvas(file: File, maxDim = 640): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas;
  } finally {
    bitmap.close();
  }
}

/**
 * On-device MediaPipe L1.5 face & hand detector.
 * Lazy-loads WASM and models on first invocation — zero impact on initial page load.
 */
export async function detectPersonAndHand(file: File): Promise<MediaPipePersonResult> {
  const startedAt = performance.now();
  const [faceDetector, handLandmarker, canvas] = await Promise.all([
    getFaceDetector(),
    getHandLandmarker(),
    decodeToCanvas(file, 640),
  ]);

  const faceResult = faceDetector.detect(canvas);
  const handResult = handLandmarker.detect(canvas);

  const facesCount = faceResult.detections?.length ?? 0;
  const handsCount = handResult.landmarks?.length ?? 0;

  return {
    facesCount,
    handsCount,
    hasPersonOrHand: facesCount > 0 || handsCount > 0,
    durationMs: Math.round(performance.now() - startedAt),
  };
}

/**
 * On-device MediaPipe L1.5 MobileNetV3 semantic image embedder for high-accuracy
 * multi-angle batch duplicate detection.
 */
export async function computeSemanticEmbedding(file: File): Promise<number[]> {
  const [embedder, canvas] = await Promise.all([
    getImageEmbedder(),
    decodeToCanvas(file, 320),
  ]);
  const result = embedder.embed(canvas);
  const floatEmbedding = result.embeddings?.[0]?.floatEmbedding;
  if (!floatEmbedding || floatEmbedding.length === 0) {
    throw new Error("MediaPipe ImageEmbedder returned an empty embedding.");
  }
  return Array.from(floatEmbedding);
}
