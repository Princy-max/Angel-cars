import { useCallback, useEffect, useRef, useState } from 'react';
import type { DictationFieldKey } from '../types/car';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface UseVoiceDictationOptions {
  onFieldUpdate: (field: DictationFieldKey, value: string) => void;
  onNotify: (message: string, variant: 'info' | 'warning' | 'error' | 'success') => void;
}

export function useVoiceDictation({ onFieldUpdate, onNotify }: UseVoiceDictationOptions) {
  const [activeField, setActiveField] = useState<DictationFieldKey | null>(null);
  const [interimSnippet, setInterimSnippet] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseValueRef = useRef<string>('');
  const finalizedTextRef = useRef<string>('');
  const activeFieldRef = useRef<DictationFieldKey | null>(null);

  const isSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    activeFieldRef.current = null;
    setActiveField(null);
    setInterimSnippet('');
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // Already stopped
        }
      }
    }
  }, []);

  const toggleFieldDictation = useCallback(
    (field: DictationFieldKey, currentFieldValue: string) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        onNotify(
          'Voice typing is not supported in this browser. Please open Angel Cars in Google Chrome for voice dictation.',
          'warning'
        );
        return;
      }

      // Tapping the already active mic stops it cleanly
      if (activeFieldRef.current === field) {
        stopListening();
        return;
      }

      // Only one mic can listen at a time: stop any previous session first
      if (recognitionRef.current) {
        stopListening();
      }

      const recognition = new Ctor();
      recognition.lang = 'en-IN';
      recognition.continuous = true;
      recognition.interimResults = true;

      const trimmedExisting = currentFieldValue.trimEnd();
      baseValueRef.current = trimmedExisting;
      finalizedTextRef.current = '';
      activeFieldRef.current = field;
      recognitionRef.current = recognition;
      setActiveField(field);
      setInterimSnippet('');

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        if (activeFieldRef.current !== field) return;

        let newFinal = '';
        let interim = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            newFinal += text;
          } else {
            interim += text;
          }
        }

        if (newFinal) {
          finalizedTextRef.current = `${finalizedTextRef.current} ${newFinal}`.trim();
        }

        const spokenCombined = `${finalizedTextRef.current} ${interim}`.trim();
        const combined = baseValueRef.current
          ? spokenCombined
            ? `${baseValueRef.current} ${spokenCombined}`
            : baseValueRef.current
          : spokenCombined;

        setInterimSnippet(interim.trim());
        onFieldUpdate(field, combined);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const code = event.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          onNotify(
            'Microphone permission was denied. Tap the lock icon in your browser address bar, allow Microphone, and try again.',
            'error'
          );
          stopListening();
          return;
        }
        if (code === 'audio-capture') {
          onNotify('No working microphone was detected on this device.', 'error');
          stopListening();
          return;
        }
        if (code === 'no-speech') {
          onNotify('No speech heard — tap the mic again and speak clearly.', 'info');
          return;
        }
        if (code === 'network') {
          onNotify('Speech recognition service requires an active internet connection in Chrome.', 'error');
          stopListening();
          return;
        }
        if (code !== 'aborted') {
          onNotify(`Voice input stopped (${code}). Tap the mic to resume.`, 'warning');
          stopListening();
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
          activeFieldRef.current = null;
          setActiveField(null);
          setInterimSnippet('');
        }
      };

      try {
        recognition.start();
      } catch {
        onNotify('Could not start microphone. Please tap the mic button once more.', 'error');
        stopListening();
      }
    },
    [onFieldUpdate, onNotify, stopListening]
  );

  // Stop all listening automatically on unmount
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isSupported,
    activeField,
    interimSnippet,
    toggleFieldDictation,
    stopListening,
  };
}
