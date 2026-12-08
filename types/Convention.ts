export type ConventionTerminationReason =
  | 'by_psy'
  | 'by_univ'
  | 'suspension'
  | 'radiation';

export type Convention = {
  id: string;
  previous_convention_id: string | null;
  name: string | null;
  psychologist_id: string;
  university_id: string;
  start_date: Date;
  end_date: Date;
  initial_end_date: Date;
  termination_reason: ConventionTerminationReason | null;
  comment: string | null;
  created_at: Date;
  updated_at: Date;
};

type ConventionPeriod = {
  start_date: Date;
  end_date: Date;
  university_id: string;
  termination_reason: ConventionTerminationReason | null;
};
export type ConventionStatus = {
  currentConvention: {
    start_date: Date;
    end_date: Date;
    university_id: string;
  } | null;
  isRadiated: boolean;
  activePeriods: ConventionPeriod[];
};
