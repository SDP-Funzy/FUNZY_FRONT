'use client';

import { isHeartCardWritten } from '@sdp/core';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CardStrip } from '@/components/write/CardStrip';
import { HeartCardEditor } from '@/components/write/HeartCardEditor';
import { Button } from '@/components/ui/Button';
import { Header } from '@/components/ui/Header';
import { PageDots } from '@/components/ui/PageDots';
import { Popup } from '@/components/ui/Popup';
import { useWriteDraft } from '@/hooks/write/useWriteDraft';
import { useGiftDraft } from '@/hooks/write/useGiftDraft';
import { ROUTES } from '@/lib/routes';
import { validateGiftDraft } from '@/lib/giftDraft';

type PopupState = 'giftCardMissing' | 'emptyCard' | 'incompleteGift' | null;

/**
 * 마음카드 작성 화면 (Figma 홈화면 - 마음카드)
 * - 카드 편집, 카드 추가·넘기기(최대 4장)
 * - 전송하기: 본문이 빈 카드가 있으면 안내, 선물카드가 아직이면 "선물카드가 남았어요" 확인 → 전송 미리보기
 * 선물카드와 작성 상태를 공유하고, 일부만 작성한 경우 이어 쓰도록 안내한다.
 */
export const WriteScreen = () => {
  const router = useRouter();
  const { cards, currentIndex, goTo } = useWriteDraft();
  const gift = useGiftDraft();
  const [popup, setPopup] = useState<PopupState>(null);
  const giftIssue = validateGiftDraft(gift, id => Boolean(gift.photos[id]));

  const handleSend = () => {
    const emptyIndex = cards.findIndex((card) => !isHeartCardWritten(card));
    if (emptyIndex !== -1) {
      goTo(emptyIndex);
      setPopup('emptyCard');
      return;
    }
    if (gift.hasContent) {
      if (!gift.isComplete) { setPopup('incompleteGift'); return; }
      router.push(ROUTES.writePreview);
      return;
    }
    setPopup('giftCardMissing');
  };

  const goToGiftCard = () => {
    if (gift.hasContent && giftIssue?.index != null) gift.select(giftIssue.index);
    setPopup(null);
    router.push(ROUTES.writeGift);
  };

  return (
    <div className="flex flex-1 flex-col bg-cream">
      <Header
        className="bg-cream"
        paddingClassName="px-[17px]"
        left={<Image src="/images/logo-funzy-small.svg" alt="Funzy" width={83} height={56} priority />}
      />

      <CardStrip />

      <div className="mt-[31px] px-[20px]">
        <HeartCardEditor />
      </div>

      <div className="mt-[32px] flex justify-center">
        <PageDots
          count={cards.length}
          activeIndex={currentIndex}
          onSelect={goTo}
          getLabel={(index) => `${index + 1}번째 카드로 이동`}
        />
      </div>

      <div className="mt-[29px] flex gap-[14px] px-[24px] pb-[calc(35px+env(safe-area-inset-bottom,0px))]">
        <Button variant="primary" onClick={handleSend} className="flex-1">
          전송하기
        </Button>
        <Button variant="accent" onClick={goToGiftCard} className="flex-1">
          선물카드 쓰기
        </Button>
      </div>

      <Popup
        isOpen={popup === 'giftCardMissing'}
        title="앗! 아직 선물카드가 남았어요!"
        description="선물카드가 아직 작성되지 않았습니다. 그래도 전송하시겠나요?"
        cancelLabel="선물카드 쓰기"
        confirmLabel="전송하기"
        onCancel={goToGiftCard}
        onConfirm={() => {
          setPopup(null);
          router.push(ROUTES.writePreview);
        }}
      />
      <Popup
        isOpen={popup === 'emptyCard'}
        title="아직 비어 있는 카드가 있어요"
        description="마음카드 내용을 채워주세요."
        showCancel={false}
        confirmLabel="확인"
        onCancel={() => setPopup(null)}
        onConfirm={() => setPopup(null)}
      />
      <Popup
        isOpen={popup === 'incompleteGift'}
        title="선물카드를 확인해 주세요"
        description={giftIssue?.message ?? '작성 중인 선물카드를 마저 채워 주세요.'}
        showCancel={false}
        confirmLabel="선물카드 쓰기"
        onCancel={() => setPopup(null)}
        onConfirm={goToGiftCard}
      />
    </div>
  );
};
