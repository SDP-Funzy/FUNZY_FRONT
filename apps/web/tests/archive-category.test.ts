import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEART_CARD_CATEGORIES } from '@sdp/core';
import type { ArchiveCard, ArchiveHome } from '@sdp/core';
import { applyArchiveCategoryEdit, applyArchiveCategoryEdits, archiveCategoryNameError, isBuiltinArchiveCategory } from '../lib/archiveCategoryDraft';
import type { ArchiveCategoryHome } from '../lib/archiveCategoryDraft';

const base = (): ArchiveHome => ({ memberId: 1, nickname: 'funzy', title: '아카이브', profileImageUrl: null, empty: true,
  sections: HEART_CARD_CATEGORIES.map((category, index) => ({ category, displayName: ['음악', '영화', '장소', '책', '패션', '기타'][index]!, cards: [], empty: true, thumbnailImageUrl: null })) });
const card = (id: number): ArchiveCard => ({ archiveCardId: id, letterCardId: id + 100, category: 'MUSIC', imageUrl: id === 1 ? null : `https://images.test/${id}.png`, messagePreview: '카드 내용', archivedAt: '2026-12-02' });

test('이름은 앞뒤 공백을 정리하고 길이와 기본·사용자 이름 중복을 검사한다', () => {
  const home = base();
  for (const name of [' ', '가', '가'.repeat(21), ' 음악 ']) assert.equal(applyArchiveCategoryEdit(home, { type: 'add', id: 'custom-1', name }), home);
  const added = applyArchiveCategoryEdit(home, { type: 'add', id: 'custom-1', name: '  Memories  ' });
  assert.equal(added.sections.at(-1)?.displayName, 'Memories');
  assert.equal(applyArchiveCategoryEdit(added, { type: 'add', id: 'custom-2', name: 'memories' }), added);
  assert.equal(applyArchiveCategoryEdit(added, { type: 'add', id: 'custom-1', name: '새 이름' }), added);
  assert.equal(home.sections.length, 6);
});

test('모든 기본 카테고리는 추가 덮어쓰기·이름 변경·삭제를 막는다', () => {
  const home = base();
  for (const id of HEART_CARD_CATEGORIES) {
    assert.equal(isBuiltinArchiveCategory(id), true);
    assert.equal(applyArchiveCategoryEdit(home, { type: 'add', id, name: '새 이름' }), home);
    assert.equal(applyArchiveCategoryEdit(home, { type: 'rename', id, name: '새 이름' }), home);
    assert.equal(applyArchiveCategoryEdit(home, { type: 'remove', id }), home);
  }
});

test('사용자 카테고리 이름 변경은 ID와 카드를 유지하고 다른 이름과 중복할 수 없다', () => {
  const added = applyArchiveCategoryEdit(base(), { type: 'add', id: 'custom-1', name: '추억 모음' });
  const target = added.sections.find(section => section.category === 'custom-1')!;
  const home: ArchiveCategoryHome = { ...added, sections: added.sections.map(section => section === target ? { ...section, cards: [card(1)], empty: false } : section) };
  const changed = applyArchiveCategoryEdit(home, { type: 'rename', id: 'custom-1', name: '  새 추억  ' });
  const after = changed.sections.find(section => section.category === 'custom-1')!;
  assert.equal(after.displayName, '새 추억'); assert.deepEqual(after.cards, [card(1)]);
  assert.equal(archiveCategoryNameError(changed, '새 추억', 'custom-1'), null);
  assert.equal(applyArchiveCategoryEdit(changed, { type: 'rename', id: 'custom-1', name: '기타' }), changed);
  assert.equal(home.sections.at(-1)?.displayName, '추억 모음');
});

test('삭제하면 원본 카드 ID·내용을 유지하며 기타로 이동하고 개수를 중복하지 않는다', () => {
  const home: ArchiveCategoryHome = { ...base(), empty: false, sections: [
    ...base().sections.filter(section => section.category !== 'ETC'),
    { category: 'ETC', displayName: '기타', cards: [card(1), card(2)], empty: false, thumbnailImageUrl: 'https://images.test/2.png' },
    { category: 'custom-1', displayName: '추억', cards: [card(2), card(3)], empty: false, thumbnailImageUrl: 'https://images.test/3.png' },
  ] };
  const result = applyArchiveCategoryEdit(home, { type: 'remove', id: 'custom-1' });
  assert.ok(!result.sections.some(section => section.category === 'custom-1'));
  const other = result.sections.find(section => section.category === 'ETC')!;
  assert.deepEqual(other.cards.map(item => item.archiveCardId), [1, 2, 3]); assert.ok(other.cards.every(item => item.category === 'ETC' || item.archiveCardId === 1));
  assert.equal(other.cards.at(-1)?.letterCardId, 103); assert.equal(other.cards.at(-1)?.messagePreview, '카드 내용'); assert.equal(other.thumbnailImageUrl, 'https://images.test/2.png');
  assert.equal(result.empty, false); assert.equal(home.sections.length, 7);
});

test('기타가 빠진 응답에도 삭제한 카드가 유실되지 않도록 기타를 만든다', () => {
  const home: ArchiveCategoryHome = { ...base(), sections: [{ category: 'custom-1', displayName: '추억', cards: [card(3)], empty: false, thumbnailImageUrl: null }] };
  const result = applyArchiveCategoryEdit(home, { type: 'remove', id: 'custom-1' });
  assert.equal(result.sections.length, 1); assert.equal(result.sections[0]?.category, 'ETC'); assert.equal(result.sections[0]?.cards[0]?.archiveCardId, 3);
});

test('임시 작업을 다시 적용해도 서버의 카드 갱신을 보존한다', () => {
  const home = base(); home.sections[0] = { ...home.sections[0]!, cards: [card(1)], empty: false };
  const edits = [{ type: 'add' as const, id: 'custom-1', name: '추억' }, { type: 'rename' as const, id: 'custom-1', name: '새 추억' }];
  const first = applyArchiveCategoryEdits(home, edits);
  const refreshed = structuredClone(home); refreshed.sections[0]!.cards.push(card(2));
  const next = applyArchiveCategoryEdits(refreshed, edits);
  assert.equal(first.sections[0]?.cards.length, 1); assert.equal(next.sections[0]?.cards.length, 2); assert.equal(next.sections.at(-1)?.displayName, '새 추억');
});

test('빈 사용자 카테고리와 없는 ID 삭제는 원본 카드에 영향을 주지 않는다', () => {
  const home = base(); const added = applyArchiveCategoryEdit(home, { type: 'add', id: 'custom-1', name: '추억' });
  assert.deepEqual(applyArchiveCategoryEdit(added, { type: 'remove', id: 'custom-1' }), home);
  assert.equal(applyArchiveCategoryEdit(home, { type: 'remove', id: 'missing' }), home);
});
