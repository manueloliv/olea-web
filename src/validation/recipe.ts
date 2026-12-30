import * as yup from 'yup';
import { ALLOWED_EXTENSIONS, MAX_PHOTOS } from '@/utils/photo';

const photoSchema = yup.object({
  base64Data: yup.string().min(10).required(),
  extension: yup.string().oneOf([...ALLOWED_EXTENSIONS]).required(),
  sizeBytes: yup.number().integer().positive().max(3 * 1024 * 1024).required(),
  order: yup.number().integer().min(0).max(4),
});

const ingredientSchema = yup
  .object({
    ingredientId: yup.string().uuid(),
    freeTextName: yup.string().trim().min(1).max(100),
    quantity: yup.number().positive('La cantidad debe ser mayor a 0.').max(100_000).required(),
    measureId: yup.string().uuid('Selecciona una medida.').required(),
    allergenIds: yup.array().of(yup.string().uuid()).max(20),
    order: yup.number().integer().min(0).max(200),
  })
  .test('named', 'Escribe un nombre o elige un ingrediente del catálogo.', (value) =>
    Boolean(value?.ingredientId || value?.freeTextName),
  );

const stepSchema = yup.object({
  content: yup.string().trim().min(1, 'Escribe el paso.').max(4000).required(),
  timerSeconds: yup.number().integer().positive().max(86_400),
  order: yup.number().integer().min(0).max(200).required(),
  referencedIngredientIndexes: yup
    .array()
    .of(yup.number().integer().min(0).max(99))
    .max(50),
});

export const recipeSchema = yup.object({
  name: yup.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(120).required(),
  description: yup.string().trim().max(2000),
  categoryId: yup.string().uuid('Selecciona una categoría.').required(),
  prepTimeMinutes: yup.number().integer().min(0).max(1440),
  cookTimeMinutes: yup.number().integer().min(0).max(1440),
  servings: yup.number().integer().min(1).max(100).required(),
  videoUrl: yup
    .string()
    .trim()
    .url('Escribe un enlace válido.')
    .matches(/^https?:\/\//i, 'El enlace debe empezar por http:// o https://')
    .max(500),
  photos: yup.array().of(photoSchema).max(MAX_PHOTOS, 'Máximo 5 fotos por receta.'),
  ingredients: yup
    .array()
    .of(ingredientSchema)
    .min(1, 'Agrega al menos un ingrediente.')
    .max(100),
  steps: yup.array().of(stepSchema).min(1, 'Agrega al menos un paso.').max(100),
});
