// Attachment compression, owned by one small module so Testing and Clinic
// Visits cannot drift. The user's photo is resized before it becomes a base64
// data URL — the single biggest consumer of the app's ~5-10 MB localStorage
// quota. Non-image files are returned untouched; a failed/unsupported canvas
// path always falls back to the original data URL, never to no attachment.

export const MAX_IMAGE_EDGE = 1600;
export const IMAGE_QUALITY = 0.8;

export function imageScale(width, height, maxEdge = MAX_IMAGE_EDGE) {
  const longest = Math.max(width, height);
  if (!Number.isFinite(longest) || longest <= 0 || longest <= maxEdge) return 1;
  return maxEdge / longest;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFileToDataUrl(file, { maxEdge = MAX_IMAGE_EDGE, quality = IMAGE_QUALITY } = {}) {
  const original = await readAsDataUrl(file);
  if (!file?.type || !file.type.startsWith("image/")) return original;
  if (typeof document === "undefined" || typeof Image === "undefined") return original;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = imageScale(img.naturalWidth || img.width, img.naturalHeight || img.height, maxEdge);
        if (scale >= 1) return resolve(original);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        // Never make the stored value bigger than what the user gave us.
        resolve(compressed.length < original.length ? compressed : original);
      } catch {
        resolve(original);
      }
    };
    img.onerror = () => resolve(original);
    img.src = original;
  });
}
