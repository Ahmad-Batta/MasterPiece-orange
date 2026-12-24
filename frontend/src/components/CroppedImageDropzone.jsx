import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import FileDropzone from './FileDropzone';
import ModalShell from './ModalShell';
import { cropGeometry, cropSource } from '../utils/imageCrop';

export default function CroppedImageDropzone({ file, onSelect, accept, label, hint, error, disabled, invalidMessage, actionAbove, hintDir, compact = false }) {
  const { t } = useTranslation();
  const hintId = useId();
  const [source, setSource] = useState(null);
  const [dimensions, setDimensions] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cropError, setCropError] = useState('');
  const [working, setWorking] = useState(false);
  const image = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    if (!source) return undefined;
    const url = URL.createObjectURL(source);
    const nextImage = new Image();
    let active = true;
    nextImage.onload = () => {
      if (active) { image.current = nextImage; setDimensions({ width: nextImage.naturalWidth, height: nextImage.naturalHeight }); }
    };
    nextImage.onerror = () => { if (active) setCropError(t('uploads.cropLoadError')); };
    nextImage.src = url;
    return () => { active = false; URL.revokeObjectURL(url); image.current = null; };
  }, [source, t]);

  const geometry = dimensions ? cropGeometry(dimensions, zoom, offset) : null;

  function select(next) {
    if (!next) { setCropError(''); onSelect(null); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type) || !next.size || next.size > 2 * 1024 * 1024) {
      setCropError(invalidMessage || t('uploads.cropInvalid'));
      return;
    }
    setCropError('');
    setDimensions(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setSource(next);
  }

  function close() {
    setSource(null);
    setDimensions(null);
    setCropError('');
  }

  function pan(x, y) {
    setOffset((current) => {
      const next = cropGeometry(dimensions, zoom, { x: current.x + x, y: current.y + y });
      return { x: next.x, y: next.y };
    });
  }

  function changeZoom(value) {
    const next = Number(value);
    setOffset((current) => {
      const nextGeometry = cropGeometry(dimensions, next, current);
      return { x: nextGeometry.x, y: nextGeometry.y };
    });
    setZoom(next);
  }

  async function applyCrop() {
    if (!dimensions || !image.current || working) return;
    setWorking(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, 512, 512);
      const crop = cropSource(geometry);
      context.drawImage(image.current, crop.x, crop.y, crop.size, crop.size, 0, 0, 512, 512);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      if (!blob || blob.size > 2 * 1024 * 1024) throw new Error('Crop failed');
      onSelect(new File([blob], `${source.name.replace(/\.[^.]+$/, '')}-cropped.jpg`, { type: 'image/jpeg' }));
      close();
    } catch {
      setCropError(t('uploads.cropSaveError'));
    } finally {
      setWorking(false);
    }
  }

  return <>
    <FileDropzone accept={accept} label={label} hint={hint} file={file} onSelect={select} error={error || (!source && cropError)} disabled={disabled} actionAbove={actionAbove} hintDir={hintDir} compact={compact} />
    {source && createPortal(<ModalShell className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C221E]/60 p-4" onClose={close} canClose={!working}>
      <section role="dialog" aria-modal="true" aria-labelledby="crop-title" className="max-h-[90vh] w-full max-w-md min-w-0 overflow-y-auto rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
        <h2 id="crop-title" className="text-lg font-semibold text-[#2B362E]">{t('uploads.cropTitle')}</h2>
        <p id={hintId} className="mt-2 break-words text-sm leading-relaxed text-[#1C221E]/75">{t('uploads.cropHint')}</p>
        <div dir="ltr" role="group" aria-label={t('uploads.cropPosition')} aria-describedby={hintId} tabIndex={dimensions && !working ? 0 : -1}
          className="relative mx-auto mt-4 h-64 w-64 max-w-full cursor-grab touch-none overflow-hidden bg-[#FAF9F5] ring-1 ring-[#E5E2D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] active:cursor-grabbing"
          onPointerDown={(event) => { if (!dimensions || working || !event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }; }}
          onPointerMove={(event) => { if (!drag.current || drag.current.id !== event.pointerId || working) return; pan(event.clientX - drag.current.x, event.clientY - drag.current.y); drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }; }}
          onPointerUp={(event) => { if (drag.current?.id === event.pointerId) drag.current = null; }}
          onPointerCancel={(event) => { if (drag.current?.id === event.pointerId) drag.current = null; }}
          onLostPointerCapture={(event) => { if (drag.current?.id === event.pointerId) drag.current = null; }}
          onKeyDown={(event) => {
            const steps = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };
            const step = steps[event.key];
            if (step && dimensions && !working) { event.preventDefault(); pan(step[0], step[1]); }
          }}>
          {geometry && <img src={image.current?.src} alt="" draggable="false" className="absolute max-w-none select-none" style={{ width: geometry.width, height: geometry.height, left: geometry.left, top: geometry.top }} />}
        </div>
        <label className="mt-4 block text-sm font-medium text-[#2B362E]" htmlFor="crop-zoom">{t('uploads.cropZoom')}</label>
        <input id="crop-zoom" type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => changeZoom(event.target.value)} disabled={!dimensions || working} className="mt-2 w-full accent-[#2B362E]" />
        {cropError && <p role="alert" className="mt-4 break-words text-sm text-[#B91C1C]">{cropError}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2"><Button type="button" variant="secondary" onClick={close} disabled={working}>{t('common.cancel')}</Button><Button type="button" onClick={applyCrop} loading={working} disabled={!dimensions}>{t('uploads.cropApply')}</Button></div>
      </section>
    </ModalShell>, document.body)}
  </>;
}
