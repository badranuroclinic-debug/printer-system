'use client'

import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Trash2, Plus, GripVertical, Printer, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import type { PrescriptionData } from '@/types/prescription'
import { useEffect } from 'react'

const formSchema = z.object({
  patientName: z.string().min(1, 'اسم المريض مطلوب'),
  patientAge: z.string(),
  date: z.string().min(1, 'التاريخ مطلوب'),
  medications: z.array(
    z.object({
      id: z.string(),
      medicineName: z.string().min(1, 'اسم الدواء مطلوب'),
      dosage: z.string(),
      instructions: z.string(),
    })
  ),
  notes: z.string(),
})

interface PrescriptionFormProps {
  onDataChange: (data: PrescriptionData) => void;
  onPrint: () => void;
  onSave: (data: PrescriptionData) => Promise<void>;
}

export function PrescriptionForm({ onDataChange, onPrint, onSave }: PrescriptionFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientName: '',
      patientAge: '',
      date: new Date().toISOString().split('T')[0],
      medications: [{ id: crypto.randomUUID(), medicineName: '', dosage: '', instructions: '' }],
      notes: '',
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'medications',
  })

  // Watch for changes and propagate to parent for the live preview
  useEffect(() => {
    const subscription = form.watch((value) => {
      onDataChange(value as PrescriptionData)
    })
    return () => subscription.unsubscribe()
  }, [form.watch, onDataChange])

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    await onSave(data)
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {/* Patient Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="patientName">اسم المريض</Label>
          <Input id="patientName" {...form.register('patientName')} placeholder="الاسم ثلاثي..." />
          {form.formState.errors.patientName && (
            <p className="text-sm text-destructive">{form.formState.errors.patientName.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="patientAge">السن</Label>
          <Input id="patientAge" {...form.register('patientAge')} placeholder="مثال: 45 سنة" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="date">التاريخ</Label>
        <Input id="date" type="date" {...form.register('date')} />
      </div>

      {/* Medications (Rx) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="text-lg font-bold flex items-center">
            <span className="text-2xl mr-2 text-primary font-serif">Rx</span>
            الأدوية
          </h3>
        </div>

        <div className="space-y-3">
          {fields.map((field, index) => (
            <Card key={field.id} className="relative group">
              <CardContent className="p-4 grid gap-3">
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-3">
                    <div>
                      <Input
                        placeholder="اسم الدواء..."
                        {...form.register(`medications.${index}.medicineName`)}
                        className="font-bold text-lg ltr text-left font-mono"
                        dir="ltr"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        placeholder="الجرعة (مثال: قرص كل 12 ساعة)"
                        {...form.register(`medications.${index}.dosage`)}
                      />
                      <Input
                        placeholder="التعليمات (مثال: بعد الأكل لمدة 7 أيام)"
                        {...form.register(`medications.${index}.instructions`)}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive opacity-50 group-hover:opacity-100 transition-opacity mt-1"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full border-dashed border-2 py-6 text-slate-500 hover:text-primary hover:border-primary"
          onClick={() => append({ id: crypto.randomUUID(), medicineName: '', dosage: '', instructions: '' })}
        >
          <Plus className="ml-2 h-5 w-5" />
          إضافة دواء
        </Button>
      </div>

      {/* Notes */}
      <div className="space-y-2 border-t pt-4">
        <Label htmlFor="notes">ملاحظات</Label>
        <Textarea
          id="notes"
          {...form.register('notes')}
          placeholder="أي ملاحظات إضافية، تعليمات غذائية، أو موعد الاستشارة القادمة..."
          className="min-h-[100px]"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4 pt-4 border-t sticky bottom-0 bg-white py-4 z-10 no-print">
        <Button type="button" onClick={onPrint} size="lg" className="flex-1 text-lg">
          <Printer className="ml-2 h-5 w-5" />
          طباعة
        </Button>
        <Button type="submit" variant="secondary" size="lg" className="flex-1 text-lg">
          <Save className="ml-2 h-5 w-5" />
          حفظ الروشتة
        </Button>
      </div>
    </form>
  )
}
