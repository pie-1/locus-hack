import * as faceapi from "face-api.js";

let loaded = false;

export async function loadFaceModels() {
  if (loaded) return;
  const uri = "/models";
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(uri),
    faceapi.nets.faceLandmark68Net.loadFromUri(uri),
    faceapi.nets.faceRecognitionNet.loadFromUri(uri),
  ]);
  loaded = true;
}

export async function getDescriptorFromVideo(videoEl) {
  await loadFaceModels();
  // try progressively looser options
  const attempts = [
    { inputSize: 512, scoreThreshold: 0.3 },
    { inputSize: 416, scoreThreshold: 0.2 },
    { inputSize: 320, scoreThreshold: 0.1 },
  ];
  for (const opt of attempts) {
    const det = await faceapi
      .detectSingleFace(videoEl, new faceapi.TinyFaceDetectorOptions(opt))
      .withFaceLandmarks()
      .withFaceDescriptor();
    if (det) return Array.from(det.descriptor);
  }
  return null;
}

export async function getDescriptorFromFile(file) {
  await loadFaceModels();
  const url = URL.createObjectURL(file);
  try {
    const img = await faceapi.fetchImage(url);
    const det = await faceapi
      .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.3 }))
      .withFaceLandmarks()
      .withFaceDescriptor();
    return det ? Array.from(det.descriptor) : null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function faceDistance(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}