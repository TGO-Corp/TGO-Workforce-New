export const MAX_AWARD_PHOTO_FILE_BYTES = 5 * 1024 * 1024;

/** Preserve the whole award/certificate image; resize large phone photos before upload. */
export async function prepareAwardPhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG, or WebP photo.");
  if (!file.size || file.size > MAX_AWARD_PHOTO_FILE_BYTES)
    throw new Error("Choose a photo up to 5 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("This image could not be opened. Choose another photo.");
    });
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process this photo.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.84);
    if (result.length > 1_390_000)
      throw new Error("This photo is too detailed. Try a smaller image.");
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
