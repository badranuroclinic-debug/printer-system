'use client'

import { forwardRef } from 'react'
import type { PrescriptionData, ClinicTemplateConfig } from '@/types/prescription'
import { cn } from '@/lib/utils'

interface PrescriptionPreviewProps {
  data: PrescriptionData;
  templateConfig: ClinicTemplateConfig;
  templateImageUrl?: string;
  isPrinting?: boolean;
}

export const PrescriptionPreview = forwardRef<HTMLDivElement, PrescriptionPreviewProps>(
  ({ data, templateConfig, templateImageUrl, isPrinting }, ref) => {
    
    return (
      <div 
        ref={ref}
        className={cn(
          "relative bg-white mx-auto overflow-hidden",
          !isPrinting && "shadow-2xl border print:shadow-none print:border-none",
          // A4 size - matches the actual clinic PDF templates (210 x 297mm)
          "w-[210mm] h-[297mm] print:w-[210mm] print:h-[297mm]"
        )}
        style={{ width: '210mm', height: '297mm' }}
      >
        {/* Template PNG Background - screen only, never prints */}
        {templateImageUrl && !isPrinting && (
          <img
            src={templateImageUrl}
            alt=""
            aria-hidden
            className="no-print pointer-events-none select-none absolute inset-0 w-full h-full object-fill"
            style={{ opacity: 0.55 }}
          />
        )}

        {/* Dynamic Prescription Content - z-index above PDF */}
        <div className="absolute inset-0 z-10 text-black" dir="ltr">

          {/* Patient Name — constrained box from x=30mm to x=108mm, right-aligned Arabic */}
          <div
            className="absolute font-bold overflow-hidden whitespace-nowrap"
            dir="rtl"
            style={{
              left: `${templateConfig.patient_name.x}mm`,
              top: `${templateConfig.patient_name.y}mm`,
              width: '78mm',               // name zone ends where "Age :" starts (108mm - 30mm)
              textAlign: 'right',
              fontSize: `${templateConfig.patient_name.fontSize ?? 13}pt`,
              lineHeight: 1,
            }}
          >
            {data.patientName}
          </div>

          {/* Patient Age — starts right after "Age :" (x1=124.6mm from PDF parse) */}
          <div
            className="absolute font-bold whitespace-nowrap"
            dir="ltr"
            style={{
              left: `${templateConfig.patient_age.x}mm`,
              top: `${templateConfig.patient_age.y}mm`,
              fontSize: `${templateConfig.patient_age.fontSize ?? 13}pt`,
              lineHeight: 1,
            }}
          >
            {data.patientAge}
          </div>

          {/* Date — starts right after "Date :" (x1=166.7mm from PDF parse) */}
          <div
            className="absolute font-bold whitespace-nowrap"
            dir="ltr"
            style={{
              left: `${templateConfig.date.x}mm`,
              top: `${templateConfig.date.y}mm`,
              fontSize: `${templateConfig.date.fontSize ?? 12}pt`,
              lineHeight: 1,
            }}
          >
            {data.date}
          </div>

          {/* Medications Body — RTL block, starts from left edge */}
          <div
            className="absolute"
            dir="rtl"
            style={{
              left: `${templateConfig.prescription_body.x}mm`,
              top: `${templateConfig.prescription_body.y}mm`,
              width: `${templateConfig.prescription_body.width ?? 175}mm`,
              fontSize: `${templateConfig.prescription_body.fontSize ?? 13}pt`,
            }}
          >
            {data.medications.map((med, idx) => (
              <div key={med.id || idx} className="mb-4 leading-snug">
                <div className="font-bold" dir="auto">{med.medicineName}</div>
                {(med.dosage || med.instructions) && (
                  <div className="text-sm mt-0.5 text-slate-700" dir="auto">
                    {med.dosage}{med.dosage && med.instructions ? ' — ' : ''}{med.instructions}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Notes */}
          {data.notes && (
            <div
              className="absolute whitespace-pre-wrap"
              dir="rtl"
              style={{
                left: `${templateConfig.notes.x}mm`,
                top: `${templateConfig.notes.y}mm`,
                width: `${templateConfig.notes.width ?? 175}mm`,
                fontSize: `${templateConfig.notes.fontSize ?? 11}pt`,
              }}
            >
              {data.notes}
            </div>
          )}

        </div>
      </div>
    )
  }
)

PrescriptionPreview.displayName = 'PrescriptionPreview'
