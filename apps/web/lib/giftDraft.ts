export const MIN_GIFT_CARDS = 2;
export const MAX_GIFT_CARDS = 3;
export const MAX_GIFT_NAME_LENGTH = 20;
export const MAX_GIFT_REASON_LENGTH = 150;
export type GiftPoint = { x: number; y: number };
export type GiftTool = 'pen' | 'eraser';
export type GiftStroke = {
  tool: GiftTool;
  width: number;
  points: GiftPoint[];
  /** 이 획까지 그렸을 때 잉크가 남아 있는지. 지우개로 모두 지운 경우도 구분한다. */
  hasInk: boolean;
};
export type GiftCardDraft = { id: string; name: string; strokes: GiftStroke[] };
export type GiftDraftState = { cards: GiftCardDraft[]; index: number; reason: string };
export type GiftDraftIssue = { field: 'count' | 'artwork' | 'name' | 'reason'; index: number | null; message: string };
export type GiftDraftAction =
  | { type: 'add'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'select'; index: number }
  | { type: 'name'; id: string; value: string }
  | { type: 'reason'; value: string }
  | { type: 'stroke'; id: string; stroke: GiftStroke }
  | { type: 'undo'; id: string }
  | { type: 'clear'; id: string }
  | { type: 'reset' };

export const createGiftDraft = (): GiftDraftState => ({
  cards: Array.from({ length: MIN_GIFT_CARDS }, (_, index) => ({ id: `gift-${index}`, name: '', strokes: [] })), index: 0, reason: '',
});

export const normalizeGiftPoint = (x: number, y: number, width: number, height: number): GiftPoint => ({
  x: Math.max(0, Math.min(1, width > 0 ? x / width : 0)),
  y: Math.max(0, Math.min(1, height > 0 ? y / height : 0)),
});

export const isGiftCardWritten = (card: GiftCardDraft, hasPhoto = false) =>
  hasPhoto || (card.strokes.at(-1)?.hasInk ?? false);

export const isGiftNameValid = (name: string) => name.trim().length > 0 && name.length <= MAX_GIFT_NAME_LENGTH;
export const validateGiftDraft = (state: GiftDraftState, hasPhoto: (id: string) => boolean): GiftDraftIssue | null => {
  if (state.cards.length < MIN_GIFT_CARDS || state.cards.length > MAX_GIFT_CARDS) return { field: 'count', index: null, message: '선물 후보는 2~3개 작성해 주세요.' };
  for (const [index, card] of state.cards.entries()) {
    if (!isGiftCardWritten(card, hasPhoto(card.id))) return { field: 'artwork', index, message: `${index + 1}번째 선물 후보에 그림을 그리거나 사진을 추가해 주세요.` };
    if (!isGiftNameValid(card.name)) return { field: 'name', index, message: card.name.trim() ? '선물 이름은 공백 포함 20자 이내로 입력해 주세요.' : `${index + 1}번째 선물 이름을 입력해 주세요. 공백만 입력할 수 없어요.` };
  }
  if (state.reason.length > MAX_GIFT_REASON_LENGTH) return { field: 'reason', index: null, message: '선정 이유는 공백 포함 150자 이내로 입력해 주세요.' };
  return null;
};

export const giftDraftReducer = (state: GiftDraftState, action: GiftDraftAction): GiftDraftState => {
  switch (action.type) {
    case 'reset': return createGiftDraft();
    case 'select': return action.index >= 0 && action.index < state.cards.length ? { ...state, index: action.index } : state;
    case 'name': return { ...state, cards: state.cards.map(card => card.id === action.id ? { ...card, name: action.value } : card) };
    case 'reason': return { ...state, reason: action.value };
    case 'add':
      if (state.cards.length >= MAX_GIFT_CARDS || state.cards.some(card => card.id === action.id)) return state;
      return { ...state, cards: [...state.cards, { id: action.id, name: '', strokes: [] }], index: state.cards.length };
    case 'remove': {
      if (state.cards.length <= MIN_GIFT_CARDS || !state.cards.some(card => card.id === action.id)) return state;
      const currentId = state.cards[state.index]!.id;
      const cards = state.cards.filter(card => card.id !== action.id);
      const retainedIndex = cards.findIndex(card => card.id === currentId);
      return { ...state, cards, index: retainedIndex >= 0 ? retainedIndex : Math.min(state.index, cards.length - 1) };
    }
    case 'stroke':
      if (!action.stroke.points.length) return state;
      return { ...state, cards: state.cards.map(card => card.id === action.id ? { ...card, strokes: [...card.strokes, action.stroke] } : card) };
    case 'undo':
      return { ...state, cards: state.cards.map(card => card.id === action.id ? { ...card, strokes: card.strokes.slice(0, -1) } : card) };
    case 'clear':
      return { ...state, cards: state.cards.map(card => card.id === action.id ? { ...card, strokes: [] } : card) };
  }
};
