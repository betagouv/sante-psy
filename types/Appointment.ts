import { EnrichedPatient } from './Patient';

export type Appointment = {
  id: string;
  psychologistId: string;
  appointmentDate: string;
  patientId: string;
  deleted: boolean;
  updatedAt?: string;
  createdAt?: string;
  badges?: string[];
  univYear?: string;
  convention_id?: string | null;
};

export type AppointmentWithPatient = Appointment & EnrichedPatient;

export interface AppointmentByYear {
  [univYear: string]: Appointment[];
}

export type AppointmentInfo = {
  date: Date;
  badges: string[];
  count: number;
};
