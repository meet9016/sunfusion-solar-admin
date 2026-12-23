import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

export function getLatestFollowUpNote(lead: any): string {
  const followUps = Array.isArray(lead?.followUps) ? lead.followUps : [];
  const validFollowUps = followUps.filter(
    (f: any) => typeof f?.note === 'string' && f.note.trim().length > 0
  );

  if (validFollowUps.length > 0) {
    let latest = validFollowUps[validFollowUps.length - 1];
    let latestTime = latest?.createdAt ? new Date(latest.createdAt).getTime() : NaN;

    for (let i = 0; i < validFollowUps.length - 1; i++) {
      const f = validFollowUps[i];
      const t = f?.createdAt ? new Date(f.createdAt).getTime() : NaN;
      if (!Number.isNaN(t) && (Number.isNaN(latestTime) || t > latestTime)) {
        latest = f;
        latestTime = t;
      }
    }

    return latest.note.trim();
  }

  return typeof lead?.note === 'string' && lead.note.trim() ? lead.note.trim() : '';
}

interface FollowUpNoteCellProps {
  note?: string;
}

export default function FollowUpNoteCell({ note }: FollowUpNoteCellProps) {
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [tooltip, setTooltip] = useState<{
    top: number;
    left: number;
    placement: 'top' | 'bottom';
  } | null>(null);

  const rawNote = typeof note === 'string' ? note.trim() : '';
  const singleLinePreview = rawNote.replace(/\s+/g, ' ').trim();

  useEffect(() => {
    if (!tooltip) return;
    const close = () => setTooltip(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [tooltip]);

  if (!rawNote) {
    return <span className="text-gray-400">-</span>;
  }

  const handleMouseEnter = () => {
    const el = textRef.current;
    if (!el) return;

    const isOverflowing =
      el.scrollWidth > el.clientWidth || /\r|\n/.test(rawNote);
    if (!isOverflowing) return;

    const rect = el.getBoundingClientRect();
    const tooltipMaxWidth = 320;
    const viewportW = window.innerWidth;
    const placement: 'top' | 'bottom' = rect.top > 120 ? 'top' : 'bottom';

    const idealLeft = rect.left + rect.width / 2;
    const minLeft = tooltipMaxWidth / 2 + 12;
    const maxLeft = viewportW - tooltipMaxWidth / 2 - 12;
    const clampedLeft =
      minLeft <= maxLeft
        ? Math.min(Math.max(idealLeft, minLeft), maxLeft)
        : viewportW / 2;

    setTooltip({
      top: placement === 'top' ? rect.top - 8 : rect.bottom + 8,
      left: clampedLeft,
      placement,
    });
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  return (
    <>
      <span
        ref={textRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="block max-w-[180px] truncate text-sm text-gray-700 cursor-default"
      >
        {singleLinePreview}
      </span>

      {tooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: tooltip.top,
              left: tooltip.left,
              transform:
                tooltip.placement === 'top'
                  ? 'translate(-50%, -100%)'
                  : 'translate(-50%, 0)',
              zIndex: 9999,
            }}
            className="pointer-events-none max-w-[320px] rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white shadow-xl whitespace-pre-wrap break-words"
          >
            {rawNote}
          </div>,
          document.body
        )}
    </>
  );
}
