export interface SampleImage {
  id: string;
  fileName: string;
  label: string;
  hint: string;
  src: string;
}

export const SAMPLE_IMAGES: SampleImage[] = [
  {
    id: "off-white",
    fileName: "off-white-backdrop.png",
    label: "Near-white setup",
    hint: "Trips strict white",
    src: "/samples/off-white-backdrop.png",
  },
  {
    id: "undersized",
    fileName: "undersized-subject.png",
    label: "Small subject",
    hint: "Fails fill ratio",
    src: "/samples/undersized-subject.png",
  },
  {
    id: "edge",
    fileName: "edge-shadow.png",
    label: "Edge shadow",
    hint: "Leaves no margin",
    src: "/samples/edge-shadow.png",
  },
];

export async function fetchSampleFile(sample: SampleImage): Promise<File> {
  const response = await fetch(sample.src);
  if (!response.ok) throw new Error(`Sample image ${sample.fileName} could not be loaded`);
  const blob = await response.blob();
  return new File([blob], sample.fileName, { type: "image/png" });
}
