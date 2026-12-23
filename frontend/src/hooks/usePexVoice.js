import { useCallback, useEffect, useRef, useState } from 'react';
import { detectPexLanguage } from '../utils/pexAiCopy';
import { speakableText } from '../utils/speakableText';

function speechRecognition() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/** Device speech input and output for the assistant panel. */
export function usePexVoice({ language, onTranscript, onHeard, onBlocked }) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recRef = useRef(null);
  const handlers = useRef({});
  handlers.current = { onTranscript, onHeard, onBlocked };

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    rec?.abort?.();
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Speech = speechRecognition();
    if (!Speech || recRef.current) return;
    stopSpeaking();
    const rec = new Speech();
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    let said = '';
    rec.onresult = (event) => {
      said = Array.from(event.results || [])
        .map((result) => result[0]?.transcript || '')
        .join('')
        .trim();
      handlers.current.onTranscript?.(said);
    };
    rec.onerror = (event) => {
      said = '';
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        handlers.current.onBlocked?.();
      }
    };
    rec.onend = () => {
      if (recRef.current !== rec) return;
      recRef.current = null;
      setListening(false);
      if (said) handlers.current.onHeard?.(said);
    };
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
    }
  }, [language, stopSpeaking]);

  const speak = useCallback((text) => {
    const synth = window.speechSynthesis;
    const clean = speakableText(text);
    if (!synth || !window.SpeechSynthesisUtterance || !clean) return;
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(clean);
    utterance.lang = detectPexLanguage(clean) === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  }, []);

  useEffect(
    () => () => {
      stopListening();
      window.speechSynthesis?.cancel();
    },
    [stopListening]
  );

  return {
    supported: Boolean(speechRecognition()),
    listening,
    speaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
