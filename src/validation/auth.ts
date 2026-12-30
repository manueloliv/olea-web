import * as yup from 'yup';

const passwordRule = yup
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(72, 'La contraseña no puede superar 72 caracteres.')
  .matches(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra.')
  .matches(/\d/, 'La contraseña debe incluir al menos un número.');

const emailRule = yup.string().trim().email('Correo electrónico no válido.').max(255).required();

export const loginSchema = yup.object({
  email: emailRule,
  password: yup.string().min(8).max(72).required(),
});

export const registerSchema = yup.object({
  email: emailRule,
  password: passwordRule.required(),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Las contraseñas no coinciden.')
    .required('Confirma tu contraseña.'),
});

export const forgotPasswordSchema = yup.object({
  email: emailRule,
});

export const resetPasswordSchema = yup.object({
  email: emailRule,
  code: yup.string().matches(/^\d{6}$/, 'El código debe tener exactamente 6 dígitos.').required(),
  newPassword: passwordRule.required(),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Las contraseñas no coinciden.')
    .required('Confirma tu contraseña.'),
});
