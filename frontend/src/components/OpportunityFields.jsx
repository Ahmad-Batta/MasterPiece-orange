import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FileDropzone from './FileDropzone';
import FormField from './FormField';
import Button from './Button';
import { OpportunityCover, TechnologyChips } from './OpportunityMedia';

export default function OpportunityFields({ form, change, editing, course, errors, setErrors, busy, addTechnology }) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState('');
  const file = form.cover_image;

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectCover(selected) {
    setPreview('');
    if (!selected) {
      change('cover_image', null);
      return;
    }
    const validFormat = ['image/jpeg', 'image/png', 'image/webp'].includes(selected.type);
    if (!validFormat || !selected.size || selected.size > 2 * 1024 * 1024) {
      change('cover_image', null);
      setErrors((current) => ({ ...current, cover_image: t('provider.coverInvalid') }));
      return;
    }
    change('cover_image', selected);
  }

  return <>
    <section className="grid min-w-0 items-start gap-3 border-t border-[#E5E2D9] pt-4 sm:grid-cols-2">
      <FileDropzone compact accept="image/jpeg,image/png,image/webp" file={file} onSelect={selectCover}
        label={t(editing ? 'provider.coverReplace' : 'provider.cover')} hint={t('provider.coverHint')}
        error={errors.cover_image} disabled={busy} />
      <OpportunityCover src={file ? preview : editing?.cover_image_url} course={course} preview
        onError={() => {
          if (preview) {
            selectCover(null);
            setErrors((current) => ({ ...current, cover_image: t('provider.coverInvalid') }));
          }
        }} />
    </section>
    <section className="min-w-0 space-y-2">
      <div className="flex items-start gap-2">
        <FormField className="flex-1" label={t('provider.technologies')} placeholder="React" dir="auto"
          value={form.technology} disabled={busy} error={errors.technologies}
          onChange={(event) => change('technology', event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              addTechnology();
            }
          }} />
        <Button className="mt-7 shrink-0" variant="secondary" disabled={busy} onClick={addTechnology}>{t('common.add')}</Button>
      </div>
      <p className="text-xs text-[#1C221E]/75">{t('provider.technologyHint')}</p>
      <TechnologyChips names={form.technologies} onRemove={(name) => change('technologies', form.technologies.filter((value) => value !== name))} />
    </section>
  </>;
}
