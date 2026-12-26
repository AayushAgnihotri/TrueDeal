import { EventDirection, EventFrequency, LifeEventType } from './types';

export interface EventTypeMeta {
  type: LifeEventType;
  label: string;
  defaultDirection: EventDirection;
  defaultFrequency: EventFrequency;
}

export const LIFE_EVENT_TYPES: EventTypeMeta[] = [
  {
    type: 'salary_change',
    label: 'Salary increase / reduction',
    defaultDirection: 'inflow',
    defaultFrequency: 'monthly',
  },
  {
    type: 'job_change',
    label: 'Job change',
    defaultDirection: 'inflow',
    defaultFrequency: 'monthly',
  },
  {
    type: 'temporary_income_loss',
    label: 'Temporary income loss',
    defaultDirection: 'outflow',
    defaultFrequency: 'monthly',
  },
  {
    type: 'relocation',
    label: 'Relocation',
    defaultDirection: 'outflow',
    defaultFrequency: 'once',
  },
  {
    type: 'rent_increase',
    label: 'Rent increase',
    defaultDirection: 'outflow',
    defaultFrequency: 'monthly',
  },
  {
    type: 'property_purchase',
    label: 'Property purchase',
    defaultDirection: 'asset_purchase',
    defaultFrequency: 'once',
  },
  {
    type: 'vehicle_purchase',
    label: 'Vehicle purchase',
    defaultDirection: 'asset_purchase',
    defaultFrequency: 'once',
  },
  {
    type: 'loan_repayment',
    label: 'Loan repayment',
    defaultDirection: 'outflow',
    defaultFrequency: 'monthly',
  },
  {
    type: 'education_expense',
    label: 'Education expense',
    defaultDirection: 'outflow',
    defaultFrequency: 'once',
  },
  {
    type: 'major_purchase',
    label: 'Major one-time purchase',
    defaultDirection: 'outflow',
    defaultFrequency: 'once',
  },
  {
    type: 'recurring_expense_change',
    label: 'Recurring expense change',
    defaultDirection: 'outflow',
    defaultFrequency: 'monthly',
  },
  {
    type: 'custom',
    label: 'Custom income / expense',
    defaultDirection: 'outflow',
    defaultFrequency: 'monthly',
  },
];
