/** Reads a picked file into a `data:` URL, the form settings and templates store images in. */
export function readAsDataUrl(file: File, onLoad: (dataUrl: string) => void): void {
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result));
  reader.readAsDataURL(file);
}
