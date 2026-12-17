'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Phone,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Zap,
  Eye,
  Edit2,
  MoreVertical,
  Award,
  ThumbsDown,
  RefreshCw,
  Package,
  GripVertical
} from 'lucide-react';
import { ApiLead } from './types';

export default function KanbanCard({
  lead,
  serialNumber,
  onDragStart,
  onDragEnd,
  onView,
  onEdit,
  onMarkLost,
  onMarkWon,
  onReactivate,
  onMarkStock,
  isUpdating,
  isDragging,
  isJustDropped,
}: {
  lead: ApiLead;
  serialNumber?: number;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onView: () => void;
  onEdit?: () => void;
  onMarkLost?: () => void;
  onMarkWon?: () => void;
  onReactivate?: () => void;
  onMarkStock?: () => void;
  isUpdating?: boolean;
  isDragging?: boolean;
  isJustDropped?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isWon = lead.leadStatus?.name?.toLowerCase() === 'won';
  const isLost = lead.leadStatus?.name?.toLowerCase().includes('lost');

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const handleDragStart = (e: React.DragEvent) => {
    if (isUpdating || !onDragStart) return;
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', lead._id);
    } catch {}
    onDragStart(e);
  };

  return (
    <div
      draggable={!isUpdating && !!onDragStart}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      className={`group relative rounded-xl bg-white p-3.5 border transition-all duration-300 ease-out select-none ${
        isJustDropped
          ? 'animate-kanban-drop animate-kanban-glow border-[#502486] ring-2 ring-[#502486]/40 shadow-md'
          : ''
      } ${
        isDragging
          ? 'opacity-35 scale-[0.98] border-dashed border-[#502486] bg-purple-50/40 shadow-none'
          : isUpdating
          ? 'opacity-60 pointer-events-none'
          : onDragStart
          ? 'cursor-grab active:cursor-grabbing hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(80,36,134,0.08)] hover:border-[#502486]/40 border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
          : 'hover:-translate-y-0.5 border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
      }`}
    >
      {/* Subtle Drag Grip Indicator */}
      {onDragStart && !isUpdating && (
        <div className="absolute top-2.5 right-2 opacity-0 group-hover:opacity-40 transition-opacity pointer-events-none text-slate-400">
          <GripVertical className="h-3.5 w-3.5" />
        </div>
      )}
      {/* Loading Overlay */}
      {isUpdating && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-xs">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#502486] border-t-transparent" />
        </div>
      )}

      {/* Top Header: Lead Name & Solar kW Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            {serialNumber !== undefined && (
              <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-md bg-[#502486]/10 text-[#502486] text-[11px] font-bold shrink-0">
                {serialNumber}
              </span>
            )}
            <h4
              onClick={onView}
              className="font-semibold text-slate-900 text-sm tracking-tight truncate leading-snug cursor-pointer hover:text-[#502486] transition-colors"
              title={lead.fullName}
            >
              {lead.fullName}
            </h4>
          </div>
          {lead.companyName && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate mt-0.5">
              <Building2 className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate">{lead.companyName}</span>
            </div>
          )}
        </div>

        {/* Solar Requirement Badge */}
        {lead.kwRequirement && (
          <span className="inline-flex items-center gap-1 shrink-0 rounded-md bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-bold text-amber-900">
            <Zap className="h-3 w-3 fill-amber-500 text-amber-500" />
            <span>{lead.kwRequirement} kW</span>
          </span>
        )}
      </div>

      {/* Contact & Status Row */}
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
        {/* Phone */}
        <div className="flex items-center gap-1.5 text-slate-600 min-w-0">
          <Phone className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="font-medium text-slate-700 truncate text-xs">
            {lead.contact || 'No phone'}
          </span>
        </div>

        {/* Visit Status Chip */}
        <div
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide shrink-0 border ${lead.isVisitCompleted
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
        >
          {lead.isVisitCompleted ? (
            <>
              <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600" />
              <span>Visit Done</span>
            </>
          ) : (
            <>
              <Clock className="h-2.5 w-2.5 text-amber-600" />
              <span>Visit Pending</span>
            </>
          )}
        </div>
      </div>

      {/* Follow-up Reminder Pill */}
      {/* {(lead.nextFollowupDate || lead.nextFollowupTime) && (
        <div className="mt-2 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/80 text-[11px] font-medium text-slate-600 w-fit">
          <Calendar className="h-3 w-3 text-slate-400" />
          <span>
            Follow-up: {lead.nextFollowupDate || ''}{' '}
            {lead.nextFollowupTime ? `@ ${lead.nextFollowupTime}` : ''}
          </span>
        </div>
      )} */}

      {/* Footer: Assignee & Action Buttons */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
        {/* Assigned Staff */}
        <div className="flex items-center gap-1.5 min-w-0">
          {lead.assignedTo?.avatar ? (
            <img
              src={lead.assignedTo.avatar}
              alt=""
              className="h-5 w-5 rounded-full object-cover shrink-0 border border-slate-200"
            />
          ) : (
            <div className="h-5 w-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold shrink-0">
              {lead.assignedTo?.fullName?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <span className="truncate text-xs font-medium text-slate-600">
            {lead.assignedTo?.fullName || 'Unassigned'}
          </span>
        </div>

        {/* Clean Professional Action Toolbar */}
        <div className="flex items-center gap-0.5 shrink-0 relative" ref={menuRef}>
          {/* View */}
          <button
            type="button"
            onClick={onView}
            title="View Details"
            className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>

          {/* Edit */}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              title="Edit Lead"
              className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
          )}

          {/* More Options Menu (Dropdown) */}
          {(onMarkWon || onMarkLost || onReactivate || onMarkStock) && (
            <div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
                title="More Actions"
                className={`p-1 rounded-md transition-colors cursor-pointer ${menuOpen
                    ? 'bg-slate-200 text-slate-900'
                    : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                  }`}
              >
                <MoreVertical className="h-3.5 w-3.5" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 bottom-full mb-1 w-44 rounded-xl bg-white border border-slate-200 shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-150">
                  {onMarkWon && !isWon && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        onMarkWon();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors text-left cursor-pointer"
                    >
                      <Award className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Mark as Won</span>
                    </button>
                  )}

                  {onMarkLost && !isWon && !isLost && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        onMarkLost();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                    >
                      <ThumbsDown className="h-3.5 w-3.5 text-rose-600" />
                      <span>Mark as Lost</span>
                    </button>
                  )}

                  {onReactivate && isLost && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        onReactivate();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 transition-colors text-left cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
                      <span>Reactivate Lead</span>
                    </button>
                  )}

                  {onMarkStock && isWon && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        onMarkStock();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors text-left cursor-pointer"
                    >
                      <Package className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Assign Stock</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
