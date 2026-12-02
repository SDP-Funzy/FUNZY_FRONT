'use client';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useApiResource } from '@/hooks/common/useApiResource';
import { archiveRepository } from '@/lib/archiveService';
import { isApiError } from '@sdp/core';
import { applyArchiveCategoryEdit, applyArchiveCategoryEdits } from '@/lib/archiveCategoryDraft';
import type { ArchiveCategoryEdit } from '@/lib/archiveCategoryDraft';
const useArchiveValue = (memberId?: number) => {
  const loader = useCallback(() => memberId === undefined ? archiveRepository.home() : archiveRepository.friendHome(memberId), [memberId]);
  const resource = useApiResource(`archive-home:${memberId ?? 'self'}`, loader);
  const [category, setCategory] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [draft, setDraft] = useState<{ memberId: number | null; edits: ArchiveCategoryEdit[] }>({ memberId: null, edits: [] });
  const nextId = useRef(0);
  const denied = isApiError(resource.error) && [401, 403, 404].includes(resource.error.status);
  const data = useMemo(() => {
    if (denied || !resource.data) return null;
    return memberId === undefined && draft.memberId === resource.data.memberId ? applyArchiveCategoryEdits(resource.data, draft.edits) : resource.data;
  }, [denied, resource.data, memberId, draft]);
  const editCategory = (edit: ArchiveCategoryEdit) => {
    if (memberId !== undefined || !resource.data || !data || resource.loading || resource.error) return false;
    const source = resource.data;
    if (applyArchiveCategoryEdit(data, edit) === data) return false;
    setDraft(current => {
      const edits = current.memberId === source.memberId ? current.edits : [];
      const before = applyArchiveCategoryEdits(source, edits);
      return applyArchiveCategoryEdit(before, edit) === before ? current : { memberId: source.memberId, edits: [...edits, edit] };
    });
    return true;
  };
  const addCategory = (name: string) => {
    let id: string;
    do { id = `custom-${++nextId.current}`; } while (data?.sections.some(section => section.category === id));
    if (!editCategory({ type: 'add', id, name })) return null;
    setCategory(id); return id;
  };
  const renameCategory = (id: string, name: string) => editCategory({ type: 'rename', id, name });
  const removeCategory = (id: string) => {
    if (!editCategory({ type: 'remove', id })) return false;
    if (category === id) setCategory('ETC'); return true;
  };
  const activeCategory = category && data?.sections.some(section => section.category === category) ? category : null;
  return { ...resource, data, category: activeCategory, setCategory, zoom, setZoom, addCategory, renameCategory, removeCategory,
    hasCategoryDrafts: memberId === undefined && draft.memberId === resource.data?.memberId && draft.edits.length > 0,
    readOnly: memberId !== undefined, baseHref: memberId === undefined ? '/archive' : `/friends/${memberId}` };
};
const ArchiveApiContext = createContext<ReturnType<typeof useArchiveValue> | null>(null);
export const ArchiveApiProvider = ({ children, memberId }: { children: ReactNode; memberId?: number }) => <ArchiveApiContext.Provider value={useArchiveValue(memberId)}>{children}</ArchiveApiContext.Provider>;
export const useArchiveApi = () => {
  const value = useContext(ArchiveApiContext);
  if (!value) throw new Error('ArchiveApiProvider가 필요합니다.');
  return value;
};
