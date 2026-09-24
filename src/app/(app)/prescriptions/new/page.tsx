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

// Default field positions (from user saved layouts)
const DEFAULT_LAYOUTS: Record<string, TemplateLayout> = {
  clinic1: {
    patient_name: { x: 31.586901763224176, y: 47.702770780856426, w: 69.7103274559194, h: 9.422944813373025, fontSize: 15, bold: false, align: "right" },
    patient_age: { x: 126.95958323792078, y: 47.81096862834898, w: 15.510075566750631, h: 8.437142202885276, fontSize: 15, bold: false, align: "left" },
    date: { x: 163.6610945729333, y: 48.52026562857796, w: 37.586901763224176, h: 7.6196473551637265, fontSize: 15, bold: false, align: "right" },
    prescription_body: { x: 13.967254408060453, y: 80.72040302267003, w: 182.09068010075566, h: 118.97984886649873, fontSize: 15, bold: true, align: "left" },
    notes: { x: 12.380352644836272, y: 204.095717884131, w: 183.4130982367758, h: 42.74559193954661, fontSize: 15, bold: true, align: "left" }
  },
  clinic2: {
    patient_name: { x: 30.961758644378293, y: 46.40439661094573, w: 67.06549118387909, h: 8.076482711243417, fontSize: 15, bold: false, align: "right" },
    patient_age: { x: 121.87428440577055, y: 45.923517288756585, w: 22, h: 7.114724066865126, fontSize: 15, bold: false, align: "left" },
    date: { x: 152.16807877261277, y: 46.45248454316464, w: 45.521410579345094, h: 7.427295626288071, fontSize: 15, bold: false, align: "right" },
    prescription_body: { x: 16.656743760018323, y: 82.54774444698877, w: 178.60430501488437, h: 129.7034577513167, fontSize: 15, bold: true, align: "left" },
    notes: { x: 17.213189832837188, y: 216.2619647355164, w: 178.26768948935197, h: 47.65056102587588, fontSize: 15, bold: true, align: "left" }
  },
  clinic3: {
    patient_name: { x: 29.75956033890543, y: 94.97320815204947, w: 60.333180673231055, h: 9.038241355621707, fontSize: 13, bold: false, align: "right" },
    patient_age: { x: 116.58461186168995, y: 94.7327684909549, w: 22, h: 10, fontSize: 15, bold: false, align: "left" },
    date: { x: 153.05449965651476, y: 94.73276849095488, w: 36, h: 10, fontSize: 15, bold: false, align: "left" },
    prescription_body: { x: 10.240439661094573, y: 120.7055186626975, w: 187.6448362720403, h: 97.91733455461416, fontSize: 15, bold: true, align: "left" },
    notes: { x: 10.721318983283718, y: 223.47515456835356, w: 187.6448362720403, h: 32.983741699106936, fontSize: 15, bold: true, align: "left" }
  }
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
