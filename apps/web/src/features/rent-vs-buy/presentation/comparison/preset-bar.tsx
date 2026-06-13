'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Pencil, Save, Trash2 } from 'lucide-react';
import type { ComparisonScenario, ReferenceData } from '@rent-vs-buy/types';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { usePresets } from '@/features/rent-vs-buy/presentation/use-presets';
import type { InputsFormValues } from '../inputs/form-shape';
import { formToScenario, scenarioToForm } from './scenario-conversion';

interface PresetBarProps {
  referenceData: ReferenceData;
}

type Mode = 'idle' | 'saving' | 'renaming';

const NONE = '__none__';

export function PresetBar({ referenceData }: PresetBarProps) {
  const t = useTranslations('compare.presets');
  const { presets, saveAs, update, rename, remove, load } = usePresets();
  const { getValues, reset, watch } = useFormContext<InputsFormValues>();
  const [selectedId, setSelectedId] = useState<string>(NONE);
  const [mode, setMode] = useState<Mode>('idle');
  const [nameDraft, setNameDraft] = useState<string>('');

  const selected = presets.find((p) => p.id === selectedId) ?? null;

  function handleSelect(id: string) {
    setSelectedId(id);
    setMode('idle');
    if (id === NONE) return;
    const scenario = load(id);
    if (scenario === null) return;
    const advanced = watch('buyAdvanced') || watch('rentAdvanced');
    reset(scenarioToForm(scenario, advanced));
  }

  function currentScenario(): ComparisonScenario {
    return formToScenario(getValues(), referenceData);
  }

  function startSaving() {
    setNameDraft('');
    setMode('saving');
  }

  function startRenaming() {
    if (selected === null) return;
    setNameDraft(selected.name);
    setMode('renaming');
  }

  function confirmSave() {
    const name = nameDraft.trim();
    if (name === '') return;
    const created = saveAs(name, currentScenario());
    setSelectedId(created.id);
    setMode('idle');
  }

  function confirmRename() {
    if (selected === null) return;
    const name = nameDraft.trim();
    if (name === '') return;
    rename(selected.id, name);
    setMode('idle');
  }

  function handleUpdate() {
    if (selected === null) return;
    update(selected.id, currentScenario());
  }

  function handleDelete() {
    if (selected === null) return;
    if (!window.confirm(t('confirmDelete', { name: selected.name }))) return;
    remove(selected.id);
    setSelectedId(NONE);
    setMode('idle');
  }

  if (mode === 'saving' || mode === 'renaming') {
    return (
      <div className="flex items-center gap-2">
        <Input
          autoFocus
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (mode === 'saving' ? confirmSave : confirmRename)();
            else if (e.key === 'Escape') setMode('idle');
          }}
          placeholder={t('namePlaceholder')}
          className="h-8 w-44 text-sm"
        />
        <Button
          size="sm"
          onClick={mode === 'saving' ? confirmSave : confirmRename}
          disabled={nameDraft.trim() === ''}
        >
          {mode === 'saving' ? t('save') : t('rename')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setMode('idle')}>{t('cancel')}</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={selectedId} onValueChange={handleSelect}>
        <SelectTrigger className="h-8 w-44 text-sm">
          <SelectValue placeholder={t('none')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t('none')}</SelectItem>
          {presets.map((p) => (
            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="sm" variant="outline" onClick={startSaving}>
        <Save className="h-3.5 w-3.5" />
        {t('saveAs')}
      </Button>
      {selected !== null ? (
        <>
          <Button size="sm" variant="ghost" onClick={handleUpdate} title={t('updateTitle', { name: selected.name })}>
            {t('update')}
          </Button>
          <Button size="sm" variant="ghost" onClick={startRenaming} aria-label={t('rename')} title={t('rename')}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={handleDelete} aria-label={t('delete')} title={t('delete')} className="text-[color:var(--color-deficit)] hover:text-[color:var(--color-deficit)]">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </>
      ) : null}
    </div>
  );
}
