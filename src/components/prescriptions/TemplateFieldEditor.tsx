'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

// Physical A4 dimensions in mm
const A4_W_MM = 210
const A4_H_MM = 297

export type FieldKey = 'patient_name' | 'patient_age' | 'date' | 'prescription_body' | 'notes'

export interface FieldPosition {
  x: number   // mm from left
  y: number   // mm from top
  fontSize: number
}

export type TemplateFields = Record<FieldKey, FieldPosition>

const FIELD_LABELS: Record<FieldKey, { label: string; color: string }> = {
  patient_name:      { label: 'اسم المريض', color: '#2563eb' },
  patient_age:       { label: 'السن',       color: '#7c3aed' },
  date:              { label: 'التاريخ',    color: '#059669' },
  prescription_body: { label: 'الأدوية',   color: '#dc2626' },
  notes:             { label: 'الملاحظات', color: '#d97706' },
}

interface Props {
  clinicId: string
  templateImageUrl: string
  initialFields: TemplateFields
  onSave: (fields: TemplateFields) => void
  onClose: () => void
}

export default function TemplateFieldEditor({ clinicId, templateImageUrl, initialFields, onSave, onClose }: Props) {
  const [fields, setFields] = useState<TemplateFields>(initialFields)
  const [dragging, setDragging] = useState<FieldKey | null>(null)
  const [activeField, setActiveField] = useState<FieldKey>('patient_name')
  const imageRef = useRef<HTMLDivElement>(null)
  const dragOffset = useRef({ x: 0, y: 0 })

  // Convert px within the image div → mm
  const pxToMm = useCallback((pxX: number, pxY: number): { x: number; y: number } => {
    const rect = imageRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    const relX = pxX - rect.left
    const relY = pxY - rect.top
    return {
      x: Math.max(0, Math.min(A4_W_MM, (relX / rect.width) * A4_W_MM)),
      y: Math.max(0, Math.min(A4_H_MM, (relY / rect.height) * A4_H_MM)),
    }
  }, [])

  // Click on image → place active field there
  const handleImageClick = useCallback((e: React.MouseEvent) => {
    if (dragging) return
    const { x, y } = pxToMm(e.clientX, e.clientY)
    setFields(prev => ({
      ...prev,
      [activeField]: { ...prev[activeField], x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 },
    }))
  }, [activeField, dragging, pxToMm])

  // Drag start
  const handleMouseDown = useCallback((e: React.MouseEvent, key: FieldKey) => {
    e.stopPropagation()
    e.preventDefault()
    setDragging(key)
    setActiveField(key)

    const rect = imageRef.current?.getBoundingClientRect()
    if (!rect) return
    const fieldMm = fields[key]
    const fieldPxX = (fieldMm.x / A4_W_MM) * rect.width + rect.left
    const fieldPxY = (fieldMm.y / A4_H_MM) * rect.height + rect.top
    dragOffset.current = { x: e.clientX - fieldPxX, y: e.clientY - fieldPxY }
  }, [fields])

  // Drag move
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragging) return
      const { x, y } = pxToMm(e.clientX - dragOffset.current.x, e.clientY - dragOffset.current.y)
      setFields(prev => ({
        ...prev,
        [dragging]: { ...prev[dragging], x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 },
      }))
    }
    const handleMouseUp = () => setDragging(null)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragging, pxToMm])

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/90 flex flex-col" dir="rtl">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-slate-800 text-white shrink-0">
        <h2 className="font-bold text-lg">ضبط مواضع الحقول على القالب</h2>
        <div className="flex gap-3">
          <button
            onClick={() => onSave(fields)}
            className="px-5 py-2 bg-green-600 hover:bg-green-500 rounded-lg font-medium text-sm transition"
          >
            ✓ حفظ المواضع
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg text-sm transition"
          >
            إلغاء
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar — field selector */}
        <div className="w-56 bg-slate-800 text-white p-4 flex flex-col gap-3 shrink-0 overflow-y-auto">
          <p className="text-xs text-slate-400 mb-1">اختر الحقل، ثم اضغط على القالب لتحديد مكانه</p>
          {(Object.keys(FIELD_LABELS) as FieldKey[]).map(key => {
            const { label, color } = FIELD_LABELS[key]
            const isActive = activeField === key
            return (
              <button
                key={key}
                onClick={() => setActiveField(key)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border-2 transition ${
                  isActive ? 'border-white bg-white/10' : 'border-transparent hover:bg-white/5'
                }`}
              >
                <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
                {label}
                <span className="mr-auto text-xs text-slate-400">
                  {fields[key].x.toFixed(0)},{fields[key].y.toFixed(0)}mm
                </span>
              </button>
            )
          })}

          <div className="border-t border-slate-600 mt-2 pt-3">
            <p className="text-xs text-slate-400 mb-2">حجم الخط للحقل المختار:</p>
            <input
              type="range" min={8} max={24} step={0.5}
              value={fields[activeField].fontSize}
              onChange={e => setFields(prev => ({
                ...prev,
                [activeField]: { ...prev[activeField], fontSize: Number(e.target.value) }
              }))}
              className="w-full"
            />
            <p className="text-xs text-center text-slate-300 mt-1">{fields[activeField].fontSize}pt</p>
          </div>
        </div>

        {/* Main — Template Image with overlaid handles */}
        <div className="flex-1 overflow-auto flex items-start justify-center p-6">
          <div
            ref={imageRef}
            className="relative select-none shrink-0"
            style={{ cursor: dragging ? 'grabbing' : 'crosshair' }}
            onClick={handleImageClick}
          >
            {/* Template Image */}
            <img
              src={templateImageUrl}
              alt="قالب الروشتة"
              className="block shadow-2xl"
              style={{ maxHeight: '85vh', width: 'auto' }}
              draggable={false}
            />

            {/* Field Handles — rendered as absolute overlays */}
            {(Object.keys(FIELD_LABELS) as FieldKey[]).map(key => {
              const { label, color } = FIELD_LABELS[key]
              const field = fields[key]
              const rect = imageRef.current?.getBoundingClientRect()
              const displayW = rect?.width ?? 0
              const displayH = rect?.height ?? 0
              const pxX = (field.x / A4_W_MM) * displayW
              const pxY = (field.y / A4_H_MM) * displayH
              const isActive = activeField === key

              return (
                <div
                  key={key}
                  onMouseDown={e => handleMouseDown(e, key)}
                  style={{
                    position: 'absolute',
                    left: pxX,
                    top: pxY,
                    transform: 'translate(-50%, -50%)',
                    zIndex: isActive ? 20 : 10,
                    cursor: 'grab',
                  }}
                >
                  {/* Dot */}
                  <div
                    className="transition-transform"
                    style={{
                      width: isActive ? 18 : 14,
                      height: isActive ? 18 : 14,
                      borderRadius: '50%',
                      background: color,
                      border: `3px solid white`,
                      boxShadow: isActive ? `0 0 0 2px ${color}` : '0 1px 4px rgba(0,0,0,0.4)',
                    }}
                  />
                  {/* Label bubble */}
                  <div
                    className="absolute whitespace-nowrap text-white text-xs font-bold px-2 py-0.5 rounded"
                    style={{
                      background: color,
                      top: -24,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      opacity: isActive ? 1 : 0.75,
                    }}
                  >
                    {label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
