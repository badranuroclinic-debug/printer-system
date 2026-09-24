'use client'

import { useState, useRef, useCallback } from 'react'
import { Move } from 'lucide-react'

const A4_W_MM = 210
const A4_H_MM = 297

export type FieldKey = 'patient_name' | 'patient_age' | 'date' | 'prescription_body' | 'notes'

export interface FieldBox {
  x: number     // mm from left
  y: number     // mm from top
  w: number     // mm width
  h: number     // mm height
  fontSize: number
}

export type TemplateLayout = Record<FieldKey, FieldBox>

interface FieldData {
  patient_name: string
  patient_age: string
  date: string
  prescription_body: string
  notes: string
}

interface Props {
  templateImageUrl: string
  layout: TemplateLayout
  data: FieldData
  onDataChange: (data: FieldData) => void
  onLayoutChange: (layout: TemplateLayout) => void
  arrangeMode: boolean
}

export default function TemplateInputOverlay({
  templateImageUrl, layout, data, onDataChange, onLayoutChange, arrangeMode
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)

  /* ─── convert mm ↔ px relative to the container ─── */
  const mmToPx = useCallback((mm: number, axis: 'x' | 'y') => {
    const r = containerRef.current?.getBoundingClientRect()
    if (!r) return 0
    return axis === 'x' ? (mm / A4_W_MM) * r.width : (mm / A4_H_MM) * r.height
  }, [])

  const pxToMm = useCallback((px: number, axis: 'x' | 'y') => {
    const r = containerRef.current?.getBoundingClientRect()
    if (!r) return 0
    return axis === 'x' ? (px / r.width) * A4_W_MM : (px / r.height) * A4_H_MM
  }, [])

  /* ─── drag logic ─── */
  const dragState = useRef<{
    key: FieldKey
    startMouseX: number; startMouseY: number
    startBoxX: number;   startBoxY: number
  } | null>(null)

  const onDragStart = useCallback((e: React.MouseEvent, key: FieldKey) => {
    e.preventDefault()
    e.stopPropagation()
    dragState.current = {
      key,
      startMouseX: e.clientX, startMouseY: e.clientY,
      startBoxX: layout[key].x, startBoxY: layout[key].y,
    }

    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return
      const dx = pxToMm(ev.clientX - dragState.current.startMouseX, 'x')
      const dy = pxToMm(ev.clientY - dragState.current.startMouseY, 'y')
      const newX = Math.max(0, Math.min(A4_W_MM - layout[key].w, dragState.current.startBoxX + dx))
      const newY = Math.max(0, Math.min(A4_H_MM - layout[key].h, dragState.current.startBoxY + dy))
      onLayoutChange({ ...layout, [key]: { ...layout[key], x: newX, y: newY } })
    }
    const onUp = () => {
      dragState.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [layout, onLayoutChange, pxToMm])

  /* ─── resize logic (bottom-right corner) ─── */
  const resizeState = useRef<{
    key: FieldKey
    startMouseX: number; startMouseY: number
    startW: number; startH: number
  } | null>(null)

  const onResizeStart = useCallback((e: React.MouseEvent, key: FieldKey) => {
    e.preventDefault()
    e.stopPropagation()
    resizeState.current = {
      key,
      startMouseX: e.clientX, startMouseY: e.clientY,
      startW: layout[key].w, startH: layout[key].h ?? 10,
    }

    const onMove = (ev: MouseEvent) => {
      if (!resizeState.current) return
      const dw = pxToMm(ev.clientX - resizeState.current.startMouseX, 'x')
      const dh = pxToMm(ev.clientY - resizeState.current.startMouseY, 'y')
      onLayoutChange({
        ...layout,
        [key]: {
          ...layout[key],
          w: Math.max(15, resizeState.current.startW + dw),
          h: Math.max(6, (resizeState.current.startH ?? 10) + dh),
        }
      })
    }
    const onUp = () => {
      resizeState.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [layout, onLayoutChange, pxToMm])

  const FIELD_META: Record<FieldKey, { label: string; color: string; multiline?: boolean; type?: string }> = {
    patient_name:      { label: 'اسم المريض',  color: '#1d4ed8' },
    patient_age:       { label: 'السن',         color: '#7c3aed' },
    date:              { label: 'التاريخ',      color: '#059669', type: 'date' },
    prescription_body: { label: 'الأدوية',     color: '#dc2626', multiline: true },
    notes:             { label: 'ملاحظات',      color: '#b45309', multiline: true },
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full select-none"
      style={{ aspectRatio: `${A4_W_MM}/${A4_H_MM}` }}
    >
      {/* Template background */}
      <img
        src={templateImageUrl}
        alt=""
        aria-hidden
        draggable={false}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ userSelect: 'none' }}
      />

      {/* Overlay boxes */}
      {(Object.keys(layout) as FieldKey[]).map(key => {
        const box  = layout[key]
        const meta = FIELD_META[key]

        const pxL = `${(box.x / A4_W_MM) * 100}%`
        const pxT = `${(box.y / A4_H_MM) * 100}%`
        const pxW = `${(box.w / A4_W_MM) * 100}%`
        const pxH = box.h ? `${(box.h / A4_H_MM) * 100}%` : 'auto'

        return (
          <div
            key={key}
            className="absolute group"
            style={{ left: pxL, top: pxT, width: pxW, height: pxH }}
          >
            {/* Drag handle — only visible in arrange mode */}
            {arrangeMode && (
              <div
                onMouseDown={e => onDragStart(e, key)}
                className="absolute -top-5 right-0 flex items-center gap-1 px-1.5 py-0.5 rounded text-white text-[9px] font-bold cursor-grab active:cursor-grabbing z-20 whitespace-nowrap"
                style={{ background: meta.color, fontSize: 9 }}
              >
                <Move size={9} />
                {meta.label}
              </div>
            )}

            {/* Input / Textarea */}
            {meta.multiline ? (
              <textarea
                value={data[key]}
                onChange={e => onDataChange({ ...data, [key]: e.target.value })}
                placeholder={arrangeMode ? meta.label : ''}
                dir="rtl"
                className="w-full h-full resize-none bg-transparent outline-none border-0 p-0 leading-snug text-black placeholder:text-slate-400"
                style={{
                  fontSize: `${box.fontSize}pt`,
                  border: arrangeMode ? `1.5px dashed ${meta.color}` : '1.5px dashed transparent',
                  borderRadius: 3,
                  background: arrangeMode ? `${meta.color}0d` : 'transparent',
                }}
              />
            ) : (
              <input
                type={meta.type ?? 'text'}
                value={data[key]}
                onChange={e => onDataChange({ ...data, [key]: e.target.value })}
                placeholder={arrangeMode ? meta.label : ''}
                dir={key === 'date' ? 'ltr' : 'rtl'}
                className="w-full h-full bg-transparent outline-none border-0 p-0 text-black font-bold placeholder:text-slate-400"
                style={{
                  fontSize: `${box.fontSize}pt`,
                  border: arrangeMode ? `1.5px dashed ${meta.color}` : '1.5px dashed transparent',
                  borderRadius: 3,
                  background: arrangeMode ? `${meta.color}0d` : 'transparent',
                  textAlign: key === 'date' ? 'left' : 'right',
                }}
              />
            )}

            {/* Resize handle — bottom-right corner, arrange mode only */}
            {arrangeMode && (
              <div
                onMouseDown={e => onResizeStart(e, key)}
                className="absolute bottom-0 left-0 w-3 h-3 cursor-nwse-resize z-20"
                style={{ background: meta.color, borderRadius: '50% 0 0 0' }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
