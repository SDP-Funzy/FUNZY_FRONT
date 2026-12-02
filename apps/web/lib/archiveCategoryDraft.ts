import { HEART_CARD_CATEGORIES } from '@sdp/core';
import type { ArchiveCard, ArchiveHome, ArchiveSection, HeartCardCategory } from '@sdp/core';

export type ArchiveCategorySection = Omit<ArchiveSection, 'category'> & { category: string };
export type ArchiveCategoryHome = Omit<ArchiveHome, 'sections'> & { sections: ArchiveCategorySection[] };
export type ArchiveCategoryEdit = { type: 'add' | 'rename'; id: string; name: string } | { type: 'remove'; id: string };
export const isBuiltinArchiveCategory = (id: string) => HEART_CARD_CATEGORIES.includes(id as HeartCardCategory);
export const archiveCategoryNameError = (home: ArchiveCategoryHome, value: string, currentId?: string) => {
  const name = value.trim();
  if (name.length < 2 || name.length > 20) return '앞뒤 공백을 제외한 2~20자로 입력해 주세요.';
  if (home.sections.some(section => section.category !== currentId && section.displayName.toLowerCase() === name.toLowerCase())) return '이미 있는 카테고리 이름이에요.';
  return null;
};
const updated = (home: ArchiveCategoryHome, sections: ArchiveCategorySection[]): ArchiveCategoryHome => ({ ...home, sections, empty: sections.every(section => !section.cards.length) });
export const applyArchiveCategoryEdit = (home: ArchiveCategoryHome, edit: ArchiveCategoryEdit): ArchiveCategoryHome => {
  if (!edit.id || isBuiltinArchiveCategory(edit.id)) return home;
  if (edit.type === 'add') {
    if (home.sections.some(section => section.category === edit.id) || archiveCategoryNameError(home, edit.name)) return home;
    return updated(home, [...home.sections, { category: edit.id, displayName: edit.name.trim(), thumbnailImageUrl: null, cards: [], empty: true }]);
  }
  const target = home.sections.find(section => section.category === edit.id);
  if (!target) return home;
  if (edit.type === 'rename') {
    if (archiveCategoryNameError(home, edit.name, edit.id)) return home;
    return updated(home, home.sections.map(section => section.category === edit.id ? { ...section, displayName: edit.name.trim() } : section));
  }
  const remaining = home.sections.filter(section => section.category !== edit.id);
  if (!target.cards.length) return updated(home, remaining);
  const other = remaining.find(section => section.category === 'ETC');
  const transferred = target.cards.map((card): ArchiveCard => ({ ...card, category: 'ETC' }));
  const cards = [...new Map([...(other?.cards ?? []), ...transferred].map(card => [card.archiveCardId, card])).values()];
  const section: ArchiveCategorySection = { category: 'ETC', displayName: other?.displayName ?? '기타', cards, empty: false, thumbnailImageUrl: cards.find(card => card.imageUrl)?.imageUrl ?? null };
  return updated(home, other ? remaining.map(item => item.category === 'ETC' ? section : item) : [...remaining, section]);
};
export const applyArchiveCategoryEdits = (home: ArchiveHome, edits: ArchiveCategoryEdit[]) => edits.reduce<ArchiveCategoryHome>(applyArchiveCategoryEdit, home);
