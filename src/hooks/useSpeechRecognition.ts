import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string } | undefined;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function recognitionConstructor(): SpeechRecognitionConstructor | null {
  const global = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return global.SpeechRecognition ?? global.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition({
  lang,
  onText,
  onError,
}: {
  lang: string;
  onText: (text: string) => void;
  onError?: (error: string) => void;
}) {
  const supported = Boolean(recognitionConstructor());
  const [listening, setListening] = useState(false);
  const instance = useRef<SpeechRecognitionLike | null>(null);
  const handlers = useRef({ onText, onError });

  useEffect(() => {
    handlers.current = { onText, onError };
  }, [onText, onError]);

  const stop = useCallback(() => {
    instance.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Constructor = recognitionConstructor();
    if (!Constructor) return;
    const recognition = new Constructor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) transcript += result[0]?.transcript ?? '';
      }
      if (transcript.trim()) handlers.current.onText(transcript.trim());
    };
    recognition.onerror = (event) => {
      if (instance.current === recognition) {
        setListening(false);
        instance.current = null;
      }
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        handlers.current.onError?.(event.error);
      }
    };
    recognition.onend = () => {
      if (instance.current === recognition) {
        setListening(false);
        instance.current = null;
      }
    };
    instance.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      if (instance.current === recognition) {
        setListening(false);
        instance.current = null;
      }
      handlers.current.onError?.('start');
    }
  }, [lang]);

  useEffect(
    () => () => {
      const current = instance.current;
      if (current) {
        current.onend = null;
        current.stop();
      }
    },
    [],
  );

  return { supported, listening, start, stop };
}
