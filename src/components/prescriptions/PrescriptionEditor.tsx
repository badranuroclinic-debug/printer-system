'use client'

import { useState, useRef, useCallback, useEffect, type WheelEvent } from 'react'
import { ZoomIn, ZoomOut, Maximize2, Move, Bold, AlignRight, AlignLeft, Download, Upload } from 'lucide-react'

// Physical A4 at 96 DPI
const A4_W_PX = 794   // 210mm @ 96dpi
const A4_H_PX = 1123  // 297mm @ 96dpi
const MM_PER_PX = 210 / A4_W_PX  // 0.2645 mm/px

export type FieldKey = 'patient_name' | 'patient_age' | 'date' | 'prescription_body' | 'notes'

export interface FieldBox {
  x: number; y: number   // mm from top-left
  w: number; h: number   // mm
  fontSize: number       // pt
  bold?: boolean
  align?: 'right' | 'left'
}
export type TemplateLayout = Record<FieldKey, FieldBox>

type FieldData = Record<FieldKey, string>

const FIELD_META: Record<FieldKey, { label: string; color: string; multiline?: boolean; inputType?: string }> = {
  patient_name:      { label: 'اسم المريض',  color: '#1d4ed8' },
  patient_age:       { label: 'السن',         color: '#7c3aed' },
  date:              { label: 'التاريخ',      color: '#059669' },
  prescription_body: { label: 'الأدوية',     color: '#dc2626', multiline: true },
  notes:             { label: 'ملاحظات',      color: '#b45309', multiline: true },
}

interface Props {
  templateImageUrl: string
  layout: TemplateLayout
  data: FieldData
  onDataChange: (d: FieldData) => void
  onLayoutChange: (l: TemplateLayout) => void
  onSaveTemplate?: () => void
  onExportTemplate?: () => void
  onImportClick?: () => void
}

export default function PrescriptionEditor({ templateImageUrl, layout, data, onDataChange, onLayoutChange, onSaveTemplate, onExportTemplate, onImportClick }: Props) {
  const [zoom, setZoom] = useState(0.4)
  const [arrangeMode, setArrangeMode] = useState(false)
  const [selectedKey, setSelectedKey] = useState<FieldKey | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  // ── px helpers at current zoom ──────────────────────────────────
  const mmToPx = (mm: number) => mm / MM_PER_PX * zoom
  const pxToMm = (px: number) => px * MM_PER_PX / zoom

  // ── Mouse-wheel zoom ─────────────────────────────────────────────
  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    setZoom(z => Math.min(2, Math.max(0.25, z - e.deltaY * 0.001)))
  }

  const fitZoom = useCallback(() => {
    const w = canvasRef.current?.parentElement?.clientWidth ?? 800
    setZoom(Math.min(1, (w - 64) / A4_W_PX))
  }, [])

  // ── Drag to move ─────────────────────────────────────────────────
  const dragRef = useRef<{ key: FieldKey; ox: number; oy: number; sx: number; sy: number } | null>(null)

  const onDragStart = (e: React.MouseEvent, key: FieldKey) => {
    e.stopPropagation(); e.preventDefault()
    setSelectedKey(key)
    dragRef.current = { key, ox: layout[key].x, oy: layout[key].y, sx: e.clientX, sy: e.clientY }

    const move = (ev: MouseEvent) => {
      if (!dragRef.current) return
      const dx = pxToMm(ev.clientX - dragRef.current.sx)
      const dy = pxToMm(ev.clientY - dragRef.current.sy)
      const b = layout[dragRef.current.key]
      onLayoutChange({
        ...layout,
        [dragRef.current.key]: {
          ...b,
          x: Math.max(0, Math.min(210 - b.w, dragRef.current.ox + dx)),
          y: Math.max(0, Math.min(297 - b.h, dragRef.current.oy + dy)),
        }
      })
    }
    const up = () => { dragRef.current = null; window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  // ── Resize (SE corner) ───────────────────────────────────────────
  const resRef = useRef<{ key: FieldKey; sw: number; sh: number; sx: number; sy: number } | null>(null)

  const onResizeStart = (e: React.MouseEvent, key: FieldKey) => {
    e.stopPropagation(); e.preventDefault()
    const b = layout[key]
    resRef.current = { key, sw: b.w, sh: b.h, sx: e.clientX, sy: e.clientY }

    const move = (ev: MouseEvent) => {
      if (!resRef.current) return
      const dw = pxToMm(ev.clientX - resRef.current.sx)
      const dh = pxToMm(ev.clientY - resRef.current.sy)
      onLayoutChange({
        ...layout,
        [resRef.current.key]: {
          ...layout[resRef.current.key],
          w: Math.max(10, resRef.current.sw + dw),
          h: Math.max(5,  resRef.current.sh + dh),
        }
      })
    }
    const up = () => { resRef.current = null; window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  // ── Update selected field property ───────────────────────────────
  const updateField = (patch: Partial<FieldBox>) => {
    if (!selectedKey) return
    onLayoutChange({ ...layout, [selectedKey]: { ...layout[selectedKey], ...patch } })
  }

  const sel = selectedKey ? layout[selectedKey] : null
  const selMeta = selectedKey ? FIELD_META[selectedKey] : null

  // ── Canvas pixel size at current zoom ────────────────────────────
  const cW = A4_W_PX * zoom
  const cH = A4_H_PX * zoom

  return (
    <div className="flex flex-col h-full" dir="rtl">

      {/* ══ TOOLBAR ══════════════════════════════════════════════════ */}
      <div className="no-print shrink-0 bg-white text-slate-900 flex items-center gap-2 px-4 py-2 border-b border-slate-200 flex-wrap">

        {/* Mode Toggle */}
        <button
          onClick={() => { setArrangeMode(v => !v); setSelectedKey(null) }}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
            arrangeMode
              ? 'bg-amber-100 text-amber-700 shadow-sm border border-amber-200'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
          }`}
        >
          <Move size={13} />
          {arrangeMode ? 'إلغاء الترتيب' : '⠿ ترتيب الحقول'}
        </button>

        {arrangeMode && (
          <>
            {onSaveTemplate && (
              <button
                onClick={() => { onSaveTemplate(); setArrangeMode(false); setSelectedKey(null) }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
              >
                💾 حفظ القالب
              </button>
            )}
            {onExportTemplate && (
              <button
                onClick={onExportTemplate}
                title="تصدير القالب لجهازك"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold shadow-sm transition-all"
              >
                <Download size={13} />
                تصدير
              </button>
            )}
            {onImportClick && (
              <button
                onClick={onImportClick}
                title="استيراد قالب من جهازك"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold shadow-sm transition-all"
              >
                <Upload size={13} />
                استيراد
              </button>
            )}
          </>
        )}

        <div className="w-px h-5 bg-slate-200 mx-1" />

        {/* Field selector — arrange mode only */}
        {arrangeMode && (
          <select
            value={selectedKey ?? ''}
            onChange={e => setSelectedKey((e.target.value as FieldKey) || null)}
            className="bg-white text-slate-900 text-xs rounded-lg px-2.5 py-1.5 border border-slate-300 focus:outline-none focus:border-blue-500 shadow-sm"
          >
            <option value="">— اختر حقل —</option>
            {(Object.keys(FIELD_META) as FieldKey[]).map(k => (
              <option key={k} value={k}>{FIELD_META[k].label}</option>
            ))}
          </select>
        )}

        {/* Font controls — selected field + arrange mode */}
        {sel && arrangeMode && (
          <>
            <div className="w-px h-5 bg-slate-200 mx-1" />
            <span className="text-xs text-slate-500">حجم الخط</span>
            <div className="flex items-center bg-white rounded-lg overflow-hidden border border-slate-300 shadow-sm">
              <button
                onClick={() => updateField({ fontSize: Math.max(6, sel.fontSize - 1) })}
                className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 transition text-slate-600"
              >−</button>
              <span className="text-xs font-mono w-8 text-center text-slate-900 border-x border-slate-300">{sel.fontSize}</span>
              <button
                onClick={() => updateField({ fontSize: sel.fontSize + 1 })}
                className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 transition text-slate-600"
              >+</button>
            </div>

            <button
              onClick={() => updateField({ bold: !sel.bold })}
              title="عريض"
              className={`w-7 h-7 flex items-center justify-center rounded-lg border shadow-sm transition ${
                sel.bold ? 'bg-slate-800 text-white border-slate-800' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-300'
              }`}
            >
              <Bold size={13} />
            </button>

            <button
              onClick={() => updateField({ align: sel.align === 'left' ? 'right' : 'left' })}
              title="محاذاة"
              className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-slate-300 shadow-sm hover:bg-slate-100 text-slate-600 transition"
            >
              {sel.align === 'left' ? <AlignLeft size={13} /> : <AlignRight size={13} />}
            </button>

            {/* Field color indicator */}
            <div
              className="w-3 h-3 rounded-full border-2 border-slate-200 ml-1"
              style={{ background: selMeta?.color }}
              title={selMeta?.label}
            />
          </>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 bg-white rounded-lg px-2 py-1 border border-slate-300 shadow-sm">
          <button
            onClick={() => setZoom(z => Math.max(0.25, z - 0.1))}
            className="w-6 h-6 flex items-center justify-center hover:text-slate-900 transition text-slate-500"
          >
            <ZoomOut size={13} />
          </button>
          <span className="text-xs font-mono w-9 text-center text-slate-700">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom(z => Math.min(2, z + 0.1))}
            className="w-6 h-6 flex items-center justify-center hover:text-slate-900 transition text-slate-500"
          >
            <ZoomIn size={13} />
          </button>
          <div className="w-px h-4 bg-slate-200 mx-1" />
          <button
            onClick={fitZoom}
            title="ملاءمة الشاشة"
            className="w-6 h-6 flex items-center justify-center hover:text-slate-900 transition text-slate-500"
          >
            <Maximize2 size={13} />
          </button>
        </div>

        <div className="w-px h-5 bg-slate-200 mx-1" />

        {/* Print Button */}
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
        >
          <span>🖨</span> طباعة
        </button>
      </div>

      {/* Arrange mode hint bar */}
      {arrangeMode && (
        <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-700 flex items-center gap-2">
          <span className="font-bold text-amber-800">⠿ وضع الترتيب:</span>
          اسحب الحقل لتغيير مكانه ← اسحب المربع الصغير في الزاوية لتغيير الحجم ← اختر حقل من الشريط أعلاه للتحكم في الخط
        </div>
      )}

      {/* ═══ CANVAS AREA ═══ */}
      <div
        className="flex-1 overflow-auto flex items-start justify-center p-8 no-print"
        style={{ background: 'repeating-linear-gradient(45deg,#1e293b 0,#1e293b 10px,#172032 10px,#172032 20px)' }}
        onWheel={handleWheel as any}
        onClick={() => arrangeMode && setSelectedKey(null)}
      >
        {/* A4 Sheet */}
        <div
          ref={canvasRef}
          className="relative bg-white shadow-2xl shrink-0"
          style={{ width: cW, height: cH }}
          onClick={e => e.stopPropagation()}
        >
          {/* Template background */}
          <img
            src={templateImageUrl}
            alt=""
            draggable={false}
            className="absolute inset-0 pointer-events-none select-none"
            style={{ width: cW, height: cH }}
          />

          {/* ── Field boxes ── */}
          {(Object.keys(layout) as FieldKey[]).map(key => {
            const box  = layout[key]
            const meta = FIELD_META[key]
            const isSel = arrangeMode && selectedKey === key
            const isAny = arrangeMode

            const left   = mmToPx(box.x)
            const top    = mmToPx(box.y)
            const width  = mmToPx(box.w)
            const height = mmToPx(box.h)

            return (
              <div
                key={key}
                className="absolute"
                style={{ left, top, width, height }}
                onClick={e => { e.stopPropagation(); if (arrangeMode) setSelectedKey(key) }}
              >
                {/* Drag area — only in arrange mode */}
                {isAny && (
                  <div
                    onMouseDown={e => onDragStart(e, key)}
                    className="absolute inset-0 z-10"
                    style={{ cursor: 'move' }}
                  />
                )}

                {/* Selection border */}
                {isAny && (
                  <div
                    className="absolute inset-0 pointer-events-none rounded"
                    style={{
                      border: isSel
                        ? `2px solid ${meta.color}`
                        : `1px dashed ${meta.color}88`,
                      boxShadow: isSel ? `0 0 0 3px ${meta.color}33` : 'none',
                    }}
                  />
                )}

                {/* Label badge */}
                {isAny && (
                  <div
                    className="absolute -top-5 right-0 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-t whitespace-nowrap pointer-events-none"
                    style={{ background: meta.color, fontSize: 10 }}
                  >
                    {meta.label}  {box.x.toFixed(0)},{box.y.toFixed(0)} mm
                  </div>
                )}

                {/* Actual Input / Textarea */}
                <div className="relative z-20 w-full h-full" style={{ pointerEvents: isAny ? 'none' : 'auto' }}>
                  {meta.multiline ? (
                    <textarea
                      value={data[key]}
                      onChange={e => onDataChange({ ...data, [key]: e.target.value })}
                      placeholder={!data[key] ? meta.label : ''}
                      dir="rtl"
                      className="w-full h-full resize-none bg-transparent border-0 outline-none p-0 m-0 leading-snug text-black placeholder:text-slate-300"
                      style={{
                        fontSize: box.fontSize * zoom + 'pt',
                        fontWeight: box.bold ? 'bold' : 'normal',
                        textAlign: (box.align ?? 'right') as any,
                      }}
                    />
                  ) : (
                    <input
                      type={meta.inputType ?? 'text'}
                      value={data[key]}
                      onChange={e => onDataChange({ ...data, [key]: e.target.value })}
                      placeholder={!data[key] ? meta.label : ''}
                      dir={key === 'date' ? 'ltr' : 'rtl'}
                      className="w-full bg-transparent border-0 outline-none p-0 m-0 text-black font-bold placeholder:text-slate-300"
                      style={{
                        fontSize: box.fontSize * zoom + 'pt',
                        fontWeight: box.bold ? 'bold' : 'normal',
                        textAlign: (box.align ?? 'right') as any,
                      }}
                    />
                  )}
                </div>

                {/* SE Resize handle */}
                {isSel && (
                  <div
                    onMouseDown={e => onResizeStart(e, key)}
                    className="absolute bottom-0 left-0 z-30 rounded-br cursor-nwse-resize"
                    style={{
                      width: 12, height: 12,
                      background: meta.color,
                      border: '2px solid white',
                      borderRadius: '0 4px 0 4px',
                    }}
                  />
                )}

                {/* Corner handles (visual) — NW, NE, SW when selected */}
                {isSel && [
                  { s: { top: -4, right: -4 } },
                  { s: { top: -4, left: -4 } },
                  { s: { bottom: -4, right: -4 } },
                ].map((h, i) => (
                  <div key={i} className="absolute w-2.5 h-2.5 pointer-events-none rounded-sm"
                    style={{ ...h.s, background: 'white', border: `2px solid ${meta.color}` }}
                  />
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {/* ══ PRINT OUTPUT (no background, only text at exact positions) ══ */}
      <div className="print-only fixed inset-0 bg-white">
        <div className="relative" style={{ width: '210mm', height: '297mm' }}>
          {(Object.keys(layout) as FieldKey[]).map(key => {
            const box = layout[key]
            const val = data[key]
            if (!val) return null
            return (
              <div
                key={key}
                className="absolute overflow-hidden"
                dir={key === 'date' ? 'ltr' : 'rtl'}
                style={{
                  left: `${box.x}mm`, top: `${box.y}mm`,
                  width: `${box.w}mm`, height: `${box.h}mm`,
                  fontSize: `${box.fontSize}pt`,
                  fontWeight: box.bold ? 'bold' : 'normal',
                  textAlign: (box.align ?? 'right') as any,
                  lineHeight: 1.4,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {val}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
