'use client';

import { useRef, useState } from 'react';
import { ArchiveDialog } from '@/components/archive/ArchiveDialog';
import { useArchiveApi } from '@/components/archive/ArchiveApiProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { archiveCategoryNameError, isBuiltinArchiveCategory } from '@/lib/archiveCategoryDraft';

type Mode = { type: 'list' | 'add' } | { type: 'rename' | 'remove'; id: string };
const TEMPORARY_NOTICE = '변경 내용은 아직 영구 저장되지 않아요. 브라우저를 새로고침하면 초기화돼요.';

const CategoryNameForm = ({ id, onClose, onSaved }: { id?: string; onClose: () => void; onSaved: (message: string) => void }) => {
  const resource = useArchiveApi();
  const current = resource.data?.sections.find(section => section.category === id);
  const [name, setName] = useState(current?.displayName ?? '');
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  if (!resource.data || resource.readOnly || (id && (!current || isBuiltinArchiveCategory(id)))) return null;
  const validation = archiveCategoryNameError(resource.data, name, id);
  const unchanged = !!current && name.trim() === current.displayName;
  return <form onSubmit={event => {
    event.preventDefault(); if (busy.current || validation || unchanged || resource.loading || resource.error) return;
    busy.current = true;
    const saved = id ? resource.renameCategory(id, name) : resource.addCategory(name);
    if (saved) onSaved(id ? '카테고리 이름을 변경했어요.' : '카테고리를 추가했어요.');
    else { busy.current = false; setError('카테고리를 변경하지 못했어요. 이름과 연결 상태를 확인해 주세요.'); }
  }}>
    <label htmlFor="managed-category-name" className="mb-[10px] block text-14 font-semibold">카테고리 이름</label>
    <Input id="managed-category-name" value={name} maxLength={20} required placeholder="2~20자로 입력해 주세요" isError={!!name && !!validation}
      aria-describedby="managed-category-help" onChange={event => { setName(event.target.value); setError(null); }} onClear={() => setName('')} />
    <p id="managed-category-help" className="mt-[8px] text-12 text-gray-m-500">{validation && name ? validation : '앞뒤 공백을 제외한 2~20자, 중복 불가'}</p>
    {error && <p role="alert" className="mt-[12px] text-12 text-error">{error}</p>}
    <p className="mt-[16px] text-12 leading-[1.6] text-gray-m-400">{TEMPORARY_NOTICE}</p>
    <div className="mt-[20px] flex gap-[8px]"><Button type="button" variant="muted" className="flex-1" onClick={onClose}>취소</Button><Button type="submit" className="flex-1" disabled={!!validation || unchanged || resource.loading || !!resource.error}>{id ? '변경' : '추가'}</Button></div>
  </form>;
};

export const ArchiveCategoryManager = ({ initial, onClose, onChanged }: { initial: 'add' | 'list'; onClose: () => void; onChanged: (message: string) => void }) => {
  const resource = useArchiveApi();
  const [mode, setMode] = useState<Mode>({ type: initial });
  const deleting = useRef(false);
  if (!resource.data || resource.readOnly) return null;
  const target = 'id' in mode ? resource.data.sections.find(section => section.category === mode.id) : undefined;
  const title = mode.type === 'add' ? '카테고리 추가' : mode.type === 'rename' ? '카테고리 이름 변경' : mode.type === 'remove' ? '카테고리 삭제' : '카테고리 관리';
  const complete = (message: string) => { onChanged(message); onClose(); };
  const back = () => initial === 'add' && mode.type === 'add' ? onClose() : setMode({ type: 'list' });
  return <ArchiveDialog key={`${mode.type}:${'id' in mode ? mode.id : ''}`} title={title} onClose={onClose}>
    {mode.type === 'list' && <>
      <p className="mb-[12px] text-12 leading-[1.6] text-gray-m-500">기본 카테고리는 변경하거나 삭제할 수 없어요.</p>
      <ul aria-label="카테고리 관리 목록">{resource.data.sections.map(section => <li key={section.category} className="flex min-h-[64px] items-center gap-[8px] border-b border-gray-m-100 py-[10px]">
        <span className="min-w-0 flex-1 break-words text-14">{section.displayName}</span>
        {isBuiltinArchiveCategory(section.category) ? <span className="shrink-0 text-12 text-gray-m-400">기본</span> : <div className="flex shrink-0 gap-[4px]"><button type="button" disabled={resource.loading || !!resource.error} aria-label={`${section.displayName} 이름 변경`} onClick={() => setMode({ type: 'rename', id: section.category })} className="min-h-[44px] px-[6px] text-12 underline disabled:opacity-40">이름 변경</button><button type="button" disabled={resource.loading || !!resource.error} aria-label={`${section.displayName} 삭제`} onClick={() => setMode({ type: 'remove', id: section.category })} className="min-h-[44px] px-[6px] text-12 text-error underline disabled:opacity-40">삭제</button></div>}
      </li>)}</ul>
      <p className="mt-[16px] text-12 leading-[1.6] text-gray-m-400">{TEMPORARY_NOTICE}</p>
      <Button className="mt-[20px]" disabled={resource.loading || !!resource.error} onClick={() => setMode({ type: 'add' })}>카테고리 추가</Button>
    </>}
    {(mode.type === 'add' || mode.type === 'rename') && <CategoryNameForm id={mode.type === 'rename' ? mode.id : undefined} onClose={back} onSaved={complete} />}
    {mode.type === 'remove' && target && !isBuiltinArchiveCategory(target.category) && <>
      <p className="text-14 font-semibold break-words">‘{target.displayName}’ 카테고리를 삭제할까요?</p>
      <p className="mt-[12px] text-14 leading-[1.7]">담긴 카드는 기타로 이동하며, 원본 카드는 삭제되지 않아요.</p>
      <p className="mt-[16px] text-12 leading-[1.6] text-gray-m-400">{TEMPORARY_NOTICE}</p>
      <div className="mt-[24px] flex gap-[8px]"><Button variant="muted" className="flex-1" onClick={back}>취소</Button><Button className="flex-1" disabled={resource.loading || !!resource.error} onClick={() => {
        if (deleting.current) return; deleting.current = true;
        if (resource.removeCategory(target.category)) complete('카테고리를 삭제했어요. 담긴 카드는 기타로 이동해요.');
        else deleting.current = false;
      }}>삭제</Button></div>
    </>}
  </ArchiveDialog>;
};
