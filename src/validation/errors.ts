import { ValidationError } from 'yup';

export async function validateForm<T extends object>(
  schema: { validate: (values: T, options?: { abortEarly?: boolean }) => Promise<unknown> },
  values: T,
): Promise<Record<string, string>> {
  try {
    await schema.validate(values, { abortEarly: false });
    return {};
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    const errors: Record<string, string> = {};
    for (const inner of error.inner) {
      if (inner.path && !errors[inner.path]) errors[inner.path] = inner.message;
    }
    return errors;
  }
}
