'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import type { TemplateLayout } from '@/components/prescriptions/PrescriptionEditor'

const PrescriptionEditor = dynamic(
  () => import('@/components/prescriptions/PrescriptionEditor'),
  { ssr: false }
)

const CLINICS = [
  { id: 'clinic1', name: 'د. مدحت بدران',    image: '/clinics/clinic1/roshetta.png' },
  { id: 'clinic2', name: 'د. محمد نبيل',     image: '/clinics/clinic2/roshetta.png' },
  { id: 'clinic3', name: 'د. أحمد أبو الوفا', image: '/clinics/clinic3/roshetta.png' },
]

// Default field positions (from PDF parse)
const DEFAULT_LAYOUTS: Record<string, TemplateLayout> = {
  clinic1: {
    patient_name:      { x: 30,  y: 44, w: 75,  h: 10, fontSize: 13, bold: true,  align: 'right' },
    patient_age:       { x: 125, y: 44, w: 22,  h: 10, fontSize: 13, bold: true,  align: 'right' },
    date:              { x: 167, y: 44, w: 36,  h: 10, fontSize: 12, bold: false, align: 'right' },
    prescription_body: { x: 10,  y: 63, w: 185, h: 165, fontSize: 13, bold: false, align: 'right' },
    notes:             { x: 10,  y: 248, w: 185, h: 20, fontSize: 11, bold: false, align: 'right' },
  },
  clinic2: {
    patient_name:      { x: 30,  y: 44, w: 75,  h: 10, fontSize: 13, bold: true,  align: 'right' },
    patient_age:       { x: 125, y: 44, w: 22,  h: 10, fontSize: 13, bold: true,  align: 'right' },
    date:              { x: 167, y: 44, w: 36,  h: 10, fontSize: 12, bold: false, align: 'right' },
    prescription_body: { x: 10,  y: 63, w: 185, h: 165, fontSize: 13, bold: false, align: 'right' },
    notes:             { x: 10,  y: 248, w: 185, h: 20, fontSize: 11, bold: false, align: 'right' },
  },
  clinic3: {
    patient_name:      { x: 30,  y: 44, w: 75,  h: 10, fontSize: 13, bold: true,  align: 'right' },
    patient_age:       { x: 125, y: 44, w: 22,  h: 10, fontSize: 13, bold: true,  align: 'right' },
    date:              { x: 167, y: 44, w: 36,  h: 10, fontSize: 12, bold: false, align: 'right' },
    prescription_body: { x: 10,  y: 63, w: 185, h: 165, fontSize: 13, bold: false, align: 'right' },
    notes:             { x: 10,  y: 248, w: 185, h: 20, fontSize: 11, bold: false, align: 'right' },
  },
}

type FieldData = {
  patient_name: string; patient_age: string; date: string
  prescription_body: string; notes: string
}

// Generate spaced date (YYYY   MM      DD) for template alignment
const getDefaultDate = () => {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}   ${month}      ${day}`
}

const EMPTY: FieldData = {
  patient_name: '', patient_age: '',
  date: getDefaultDate(),
  prescription_body: '', notes: ''
}

export default function NewPrescriptionPage() {
  const [clinicId, setClinicId] = useState('clinic1')
  const [layouts, setLayouts] = useState<Record<string, TemplateLayout>>(DEFAULT_LAYOUTS)
  const [clinicData, setClinicData] = useState<Record<string, FieldData>>({
    clinic1: EMPTY,
    clinic2: EMPTY,
    clinic3: EMPTY,
  })

  const clinic = CLINICS.find(c => c.id === clinicId)!

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rxLayouts') ?? '{}')
      if (Object.keys(saved).length) setLayouts(p => ({ ...p, ...saved }))
    } catch {}
  }, [])

  const handleLayoutChange = (l: TemplateLayout) => {
    setLayouts(p => {
      const updated = { ...p, [clinicId]: l }
      try { localStorage.setItem('rxLayouts', JSON.stringify(updated)) } catch {}
      return updated
    })
  }

  const currentData = clinicData[clinicId] || EMPTY

  const handleDataChange = (newData: FieldData) => {
    setClinicData(p => ({ ...p, [clinicId]: newData }))
  }

  const handleClear = () => {
    setClinicData(p => ({ ...p, [clinicId]: EMPTY }))
  }

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(layouts[clinicId], null, 2))
    const a = document.createElement('a')
    a.href = dataStr
    a.download = `template_${clinicId}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const layout = JSON.parse(event.target?.result as string)
        handleLayoutChange(layout)
        alert('تم استيراد القالب بنجاح!')
      } catch (err) {
        alert('ملف غير صالح')
      }
    }
    reader.readAsText(file)
    e.target.value = '' // Reset input
  }

  return (
    <div className="h-full flex flex-col" dir="rtl">
      {/* Clinic selector bar */}
      <div className="no-print shrink-0 flex items-center gap-3 px-4 py-2 bg-white border-b border-slate-200 shadow-sm">
        <span className="text-sm font-medium text-slate-500">العيادة:</span>
        <div className="flex gap-2">
          {CLINICS.map(c => (
            <button
              key={c.id}
              onClick={() => setClinicId(c.id)}
              className={`px-3 py-1.5 text-sm rounded-lg border transition font-medium ${
                clinicId === c.id
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="mr-auto">
          <button
            onClick={handleClear}
            className="px-4 py-1.5 text-sm text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 font-medium transition-colors"
          >
            🧹 مسح الروشتة
          </button>
        </div>
      </div>

      {/* Main Editor */}
      <div className="flex-1 overflow-hidden relative">
        <input 
          type="file" 
          id="import-template" 
          accept=".json" 
          className="hidden" 
          onChange={handleImport} 
        />
        <PrescriptionEditor
          templateImageUrl={clinic.image}
          layout={layouts[clinicId]}
          data={currentData}
          onDataChange={handleDataChange}
          onLayoutChange={handleLayoutChange}
          onSaveTemplate={() => {
            alert(`تم حفظ القالب بنجاح لـ ${clinic.name}.`)
          }}
          onExportTemplate={handleExport}
          onImportClick={() => document.getElementById('import-template')?.click()}
        />
      </div>
    </div>
  )
}
