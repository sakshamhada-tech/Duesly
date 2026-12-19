export type ISODate = string;
export type DurationUnit = 'day' | 'week' | 'month' | 'year';
export type PlanKind = 'time' | 'class_pack';
export type BusinessType = 'gym' | 'library' | 'yoga' | 'dance' | 'other';
export type PaymentMethod = 'cash' | 'upi' | 'bank' | 'other';

export interface Plan {
  id: string;
  name: string;
  kind: PlanKind;
  pricePaise: number;
  durationValue: number;
  durationUnit: DurationUnit;
  classCount: number | null;
  archivedAt: string | null;
}

export interface Subscription {
  id: string;
  memberId: string;
  planId: string;
  planName: string;
  kind: PlanKind;
  pricePaise: number;
  classesTotal: number | null;
  classesUsed: number;
  startDate: ISODate;
  endDate: ISODate;
  exhaustedOn: ISODate | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  phoneE164: string | null;
  notes: string | null;
  joinedOn: ISODate;
  archivedAt: string | null;
}

export interface ReminderSettings {
  remindDaysBefore: number;
  overdueReminderDays: number[];
  lapseAfterDays: number;
  lowClassesThreshold: number;
}

export interface MessageTemplates {
  expiring: string;
  overdue: string;
  lowClasses: string;
}

export interface Business {
  id: string;
  name: string;
  type: BusinessType;
  upiId: string | null;
  tier: string;
  /** A sample business for a visitor trying the app; links never carry its members' numbers. */
  isDemo: boolean;
  /** In a demo, the visitor's own WhatsApp number that reminder links open (null until given). */
  demoPhoneE164: string | null;
  reminders: ReminderSettings;
  templates: MessageTemplates;
}
