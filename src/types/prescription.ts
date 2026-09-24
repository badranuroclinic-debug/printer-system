export interface Medication {
  id: string; // temp id for UI
  medicineName: string;
  dosage: string;
  instructions: string;
}

export interface PrescriptionData {
  patientName: string;
  patientAge: string;
  date: string;
  medications: Medication[];
  notes: string;
}

export interface ClinicTemplateConfig {
  patient_name: { x: number; y: number; width?: number; fontSize?: number };
  patient_age: { x: number; y: number; width?: number; fontSize?: number };
  date: { x: number; y: number; width?: number; fontSize?: number };
  prescription_body: { x: number; y: number; width: number; height: number; fontSize?: number };
  notes: { x: number; y: number; width?: number; fontSize?: number };
}
