import type { RecipePhotoInput } from '@/types/recipe';

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const MAX_PHOTOS = 5;
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;

const MIME_TO_EXT: Record<string, (typeof ALLOWED_EXTENSIONS)[number]> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function fileToPhotoInput(file: File, order: number): Promise<RecipePhotoInput> {
  const extension = MIME_TO_EXT[file.type];
  if (!extension) throw new Error('Formato de imagen no permitido. Usa JPG, PNG o WebP.');
  if (file.size > MAX_PHOTO_BYTES) throw new Error('Cada foto debe pesar menos de 3 MB.');

  const dataUrl = await readAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo procesar la imagen.');
  context.drawImage(image, 0, 0, width, height);

  let quality = 0.85;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (byteLengthOfDataUrl(output) > MAX_PHOTO_BYTES && quality > 0.4) {
    quality -= 0.1;
    output = canvas.toDataURL('image/jpeg', quality);
  }
  if (byteLengthOfDataUrl(output) > MAX_PHOTO_BYTES) {
    throw new Error('La foto es demasiado pesada incluso después de comprimirla.');
  }

  return {
    base64Data: output.split(',')[1],
    extension: 'jpg',
    sizeBytes: byteLengthOfDataUrl(output),
    order,
  };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo abrir la imagen.'));
    image.src = src;
  });
}

function byteLengthOfDataUrl(dataUrl: string): number {
  return Math.floor((dataUrl.split(',')[1]?.length ?? 0) * 0.75);
}

export function photoDataUrl(base64Data: string, extension: string): string {
  const mime = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${base64Data}`;
}
