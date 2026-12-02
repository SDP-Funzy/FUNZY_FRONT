'use client';

import { isHeartCardWritten } from '@sdp/core';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Header } from '@/components/ui/Header';
import { PageDots } from '@/components/ui/PageDots';
import { Popup } from '@/components/ui/Popup';
import { Input } from '@/components/ui/Input';
import { GiftArtwork } from '@/components/write/GiftArtwork';
import { GiftCardStrip } from '@/components/write/GiftCardStrip';
import { useGiftDraft } from '@/hooks/write/useGiftDraft';
import { useWriteDraft } from '@/hooks/write/useWriteDraft';
import { cn } from '@/lib/cn';
import { formatDotDate } from '@/lib/date';
import { isGiftCardWritten, isGiftNameValid, MIN_GIFT_CARDS, MAX_GIFT_NAME_LENGTH, MAX_GIFT_REASON_LENGTH, validateGiftDraft } from '@/lib/giftDraft';
import type { GiftDraftIssue, GiftTool } from '@/lib/giftDraft';
import { ROUTES } from '@/lib/routes';

const TOOL_CLASS = 'flex size-[32px] items-center justify-center rounded-chip focus-visible:outline-2 focus-visible:outline-orange disabled:opacity-30';
export const GiftScreen = () => {
  const gift = useGiftDraft();
  const heart = useWriteDraft();
  const router = useRouter();
  const [tool, setTool] = useState<GiftTool>('pen');
  const [notice, setNotice] = useState<GiftDraftIssue | 'emptyHeart' | null>(null);
  const [attempted, setAttempted] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const nameInvalid = attempted && !isGiftNameValid(gift.currentCard.name);
  const artworkMissing = attempted && !isGiftCardWritten(gift.currentCard, Boolean(gift.photos[gift.currentCard.id]));

  const preview = () => {
    setAttempted(true);
    const issue = validateGiftDraft(gift, id => Boolean(gift.photos[id]));
    if (issue) { if (issue.index !== null) gift.select(issue.index); setNotice(issue); return; }
    const emptyHeart = heart.cards.findIndex(card => !isHeartCardWritten(card));
    if (emptyHeart !== -1) { heart.goTo(emptyHeart); setNotice('emptyHeart'); return; }
    router.push(ROUTES.writePreview);
  };

  return (
    <div className="flex flex-1 flex-col bg-cream">
      <h1 className="sr-only">선물카드 쓰기</h1>
      <Header className="bg-cream" paddingClassName="px-[17px]" left={<Image src="/images/logo-funzy-small.svg" alt="Funzy" width={83} height={56} priority />} />
      <p className="mb-[12px] px-[24px] text-12 text-gray-m-500">선물 후보를 2~3개 작성해 주세요.</p>
      <GiftCardStrip />
      <div className="mt-[31px] px-[20px]">
        <article aria-label={`선물카드 ${gift.index + 1} / ${gift.cards.length}`}
          className="mx-auto flex w-full max-w-[362px] flex-col rounded-funzy bg-white px-[20px] py-[18px] shadow-[0_4px_6px_rgba(0,0,0,0.1)]">
          <div className="flex items-center gap-[6px]">
            <button type="button" aria-label="선물 그림 되돌리기" disabled={!gift.currentCard.strokes.length} onClick={() => gift.undo(gift.currentCard.id)} className={TOOL_CLASS}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4v6h6M4 10a8 8 0 1 1 1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" aria-label="검정 펜" aria-pressed={tool === 'pen'} onClick={() => setTool('pen')} className={cn(TOOL_CLASS, tool === 'pen' && 'bg-gray-m-50')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" aria-label="지우개" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')} className={cn(TOOL_CLASS, tool === 'eraser' && 'bg-gray-m-50')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4 14 10-11 7 7-10 11H8l-4-4v-3Zm4-5 8 7M10 21h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <span className="ml-auto text-12 text-gray-m-400">{gift.index + 1}/{gift.cards.length}</span>
            {gift.cards.length > MIN_GIFT_CARDS && <button type="button" aria-label="현재 선물카드 삭제" onClick={() => gift.remove(gift.currentCard.id)} className={TOOL_CLASS}>×</button>}
          </div>
          <div ref={artwork} className="mt-[10px]">
            <GiftArtwork key={gift.currentCard.id} card={gift.currentCard} photoUrl={gift.photos[gift.currentCard.id]?.url}
              tool={tool} onStroke={(stroke) => gift.appendStroke(gift.currentCard.id, stroke)} label={`${gift.index + 1}번째 선물 그림 그리기 영역`} />
          </div>
          {artworkMissing && <p className="mt-[8px] text-12 text-error">그림 또는 사진을 추가해 주세요.</p>}
          <div className="mt-[12px] flex items-center justify-between">
            <button type="button" aria-label="이전 선물카드" disabled={gift.index === 0} onClick={() => gift.select(gift.index - 1)} className={TOOL_CLASS}><Image src="/icons/chevron-left.svg" alt="" width={14} height={21} /></button>
            <span className="font-en text-12">{formatDotDate(new Date())}</span>
            <button type="button" aria-label="다음 선물카드" disabled={gift.index === gift.cards.length - 1} onClick={() => gift.select(gift.index + 1)} className={TOOL_CLASS}><Image src="/icons/chevron-left.svg" alt="" width={14} height={21} className="-scale-x-100" /></button>
          </div>
        </article>
        {gift.photos[gift.currentCard.id] && <button type="button" onClick={() => gift.removePhoto(gift.currentCard.id)} className="mt-[8px] text-12 text-gray-m-500 underline">현재 선물 사진 삭제</button>}
        <div className="mx-auto mt-[24px] w-full max-w-[362px]">
          <label htmlFor="gift-name" className="mb-[10px] block text-14 font-semibold">선물 이름 <span className="text-12 font-normal text-orange">필수</span></label>
          <Input ref={nameInput} id="gift-name" required maxLength={MAX_GIFT_NAME_LENGTH} value={gift.currentCard.name} isError={nameInvalid}
            aria-describedby={nameInvalid ? 'gift-name-help gift-name-error' : 'gift-name-help'} placeholder="어떤 선물인지 이름을 적어 주세요"
            onChange={event => gift.setName(gift.currentCard.id, event.target.value)} onClear={() => gift.setName(gift.currentCard.id, '')} />
          <p id="gift-name-help" className="mt-[8px] flex justify-between gap-[8px] text-12 text-gray-m-400"><span>공백 포함 20자 이내</span><span>{gift.currentCard.name.length}/{MAX_GIFT_NAME_LENGTH}</span></p>
          {nameInvalid && <p id="gift-name-error" className="mt-[6px] text-12 text-error">선물 이름을 공백만 입력하지 않고 20자 이내로 작성해 주세요.</p>}
        </div>
      </div>
      <div className="mt-[26px] flex justify-center"><PageDots count={gift.cards.length} activeIndex={gift.index} onSelect={gift.select} getLabel={(index) => `${index + 1}번째 선물카드로 이동`} /></div>
      <div className="mx-[24px] mt-[24px]">
        <label htmlFor="gift-reason" className="mb-[10px] block text-14 font-semibold">선정 이유 <span className="text-12 font-normal text-gray-m-400">선택</span></label>
        <textarea ref={reasonInput} id="gift-reason" value={gift.reason} maxLength={MAX_GIFT_REASON_LENGTH} rows={3} aria-describedby="gift-reason-help" aria-invalid={gift.reason.length > MAX_GIFT_REASON_LENGTH || undefined}
          onChange={event => gift.setReason(event.target.value)} placeholder="이 선물 후보들을 고른 이유를 적어 주세요"
          className="block min-h-[112px] w-full resize-none rounded-control border border-gray-pc-400 bg-white px-[16px] py-[14px] text-14 leading-[1.7] break-words outline-none placeholder:text-gray-m-200 focus:border-gray-pc-200" />
        <p id="gift-reason-help" className="mt-[8px] flex justify-between gap-[8px] text-12 text-gray-m-400"><span>후보 전체의 선정 이유 · 공백 포함 150자 이내</span><span className="shrink-0">{gift.reason.length}/{MAX_GIFT_REASON_LENGTH}</span></p>
      </div>
      <div className="mt-[24px] flex gap-[14px] px-[24px] pb-[calc(35px+env(safe-area-inset-bottom,0px))]">
        <Button onClick={preview} className="flex-1">전송하기</Button>
        <Button variant="accent" onClick={() => router.push(ROUTES.write)} className="flex-1">마음카드 쓰기</Button>
      </div>
      <Popup isOpen={notice !== null} title={notice === 'emptyHeart' ? '아직 비어 있는 마음카드가 있어요' : '선물카드를 확인해 주세요'}
        description={notice === 'emptyHeart' ? '마음카드 내용을 채운 뒤 미리볼 수 있어요.' : notice?.message}
        showCancel={false} confirmLabel={notice === 'emptyHeart' ? '마음카드 쓰기' : '확인'} onCancel={() => setNotice(null)}
        onConfirm={() => {
          if (notice === 'emptyHeart') router.push(ROUTES.write);
          else if (notice) { const field = notice.field; requestAnimationFrame(() => { if (field === 'name') nameInput.current?.focus(); else if (field === 'reason') reasonInput.current?.focus(); else artwork.current?.scrollIntoView({ block: 'center' }); }); }
          setNotice(null);
        }} />
    </div>
  );
};
