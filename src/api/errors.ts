import axios from 'axios';

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  timestamp: string;
}

export type DescribedError = {
  kind: 'network' | 'server' | 'unknown';
  message: string;
  status?: number;
};

export function describeApiError(error: unknown): DescribedError {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return {
        kind: 'network',
        message: 'No se pudo conectar con el servidor. Revisa tu conexión o la configuración de CORS.',
      };
    }
    const data = error.response.data as Partial<ApiErrorBody> | undefined;
    const raw = data?.message;
    let message = 'Ocurrió un error inesperado. Intenta de nuevo.';
    if (typeof raw === 'string' && raw.trim()) message = raw;
    else if (Array.isArray(raw) && raw.length) message = raw.join(' · ');
    else if (error.response.status === 413) message = 'El contenido enviado es demasiado grande.';
    else if (error.response.status === 401) message = 'Tu sesión expiró. Inicia sesión de nuevo.';
    return { kind: 'server', message, status: error.response.status };
  }
  return {
    kind: 'unknown',
    message: error instanceof Error ? error.message : 'Ocurrió un error inesperado. Intenta de nuevo.',
  };
}

export function getApiMessage(error: unknown): string {
  return describeApiError(error).message;
}
