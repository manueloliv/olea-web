import * as yup from 'yup';
import { UNIT_TYPES } from '@/types/catalog';

export const categorySchema = yup.object({
  name: yup.string().trim().min(2).max(60).required(),
  description: yup.string().trim().max(300),
});

export const ingredientSchema = yup.object({
  name: yup.string().trim().min(2).max(80).required(),
});

export const measureSchema = yup.object({
  name: yup.string().trim().min(2).max(60).required(),
  abbreviation: yup.string().trim().min(1).max(10).required(),
  description: yup.string().trim().max(300),
  unitType: yup.string().oneOf([...UNIT_TYPES]).required(),
  baseFactor: yup.number().positive().max(1_000_000).required(),
});

export const allergenSchema = yup.object({
  name: yup.string().trim().min(2).max(60).required(),
  emoji: yup.string().trim().min(1).max(8).required(),
});
