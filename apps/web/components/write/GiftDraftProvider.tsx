'use client';

import { createContext, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { createGiftDraft, giftDraftReducer, isGiftCardWritten, MIN_GIFT_CARDS, validateGiftDraft } from '@/lib/giftDraft';
import type { GiftStroke } from '@/lib/giftDraft';

export type GiftPhoto = { file: File; url: string };

const useGiftDraftValue = () => {
  const [state, dispatch] = useReducer(giftDraftReducer, undefined, createGiftDraft);
  const [photos, setPhotos] = useState<Record<string, GiftPhoto>>({});
  const photosRef = useRef(photos);
  const idCounter = useRef(MIN_GIFT_CARDS);

  useEffect(() => { photosRef.current = photos; }, [photos]);
  useEffect(() => () => { Object.values(photosRef.current).forEach(photo => URL.revokeObjectURL(photo.url)); }, []);

  const setPhoto = useCallback((id: string, photo: GiftPhoto) => {
    const previous = photosRef.current[id];
    if (previous) URL.revokeObjectURL(previous.url);
    const next = { ...photosRef.current, [id]: photo };
    photosRef.current = next;
    setPhotos(next);
  }, []);

  const removePhoto = useCallback((id: string) => {
    const photo = photosRef.current[id];
    if (!photo) return;
    URL.revokeObjectURL(photo.url);
    const next = { ...photosRef.current };
    delete next[id];
    photosRef.current = next;
    setPhotos(next);
  }, []);

  const add = useCallback(() => { dispatch({ type: 'add', id: `gift-${idCounter.current++}` }); }, []);
  const select = useCallback((index: number) => dispatch({ type: 'select', index }), []);
  const setName = useCallback((id: string, value: string) => dispatch({ type: 'name', id, value }), []);
  const setReason = useCallback((value: string) => dispatch({ type: 'reason', value }), []);
  const appendStroke = useCallback((id: string, stroke: GiftStroke) => dispatch({ type: 'stroke', id, stroke }), []);
  const undo = useCallback((id: string) => dispatch({ type: 'undo', id }), []);
  const clear = useCallback((id: string) => dispatch({ type: 'clear', id }), []);
  const remove = useCallback((id: string) => {
    if (state.cards.length <= MIN_GIFT_CARDS) return;
    removePhoto(id);
    dispatch({ type: 'remove', id });
  }, [state.cards.length, removePhoto]);
  const reset = useCallback(() => {
    Object.values(photosRef.current).forEach(photo => URL.revokeObjectURL(photo.url));
    photosRef.current = {};
    setPhotos({});
    dispatch({ type: 'reset' });
  }, []);

  const writtenCount = state.cards.filter(card => isGiftCardWritten(card, Boolean(photos[card.id]))).length;
  const hasContent = writtenCount > 0 || state.cards.some(card => card.name.length > 0) || state.reason.length > 0;
  const isComplete = validateGiftDraft(state, id => Boolean(photos[id])) === null;
  return useMemo(() => ({
    ...state, photos, currentCard: state.cards[state.index]!, writtenCount,
    hasContent, isComplete,
    setPhoto, removePhoto, add, select, setName, setReason, appendStroke, undo, clear, remove, reset,
  }), [state, photos, writtenCount, hasContent, isComplete, setPhoto, removePhoto, add, select, setName, setReason, appendStroke, undo, clear, remove, reset]);
};

export const GiftDraftContext = createContext<ReturnType<typeof useGiftDraftValue> | null>(null);
export const GiftDraftProvider = ({ children }: { children: ReactNode }) => {
  const value = useGiftDraftValue();
  return <GiftDraftContext.Provider value={value}>{children}</GiftDraftContext.Provider>;
};
