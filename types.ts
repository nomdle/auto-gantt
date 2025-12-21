export enum Role {
  ALL = 'ALL',
  FE = 'FE',
  BE = 'BE',
}

export interface Member {
  id: string;
  name: string;
  role: Role;
  capacity: number; // 0.1 to 1.0
}

export interface Task {
  id: string;
  name: string;
  role: Role; // Requirement: FE or BE
  cost: number; // 0.5 increments
  dependencyId: string | 'NONE';
}

export interface ScheduledTask {
  taskId: string;
  taskName: string;
  memberId: string;
  memberName: string;
  startDate: Date;
  endDate: Date; // Calculated based on cost / capacity + non-working days
  workDaysDuration: number; // Actual working days needed
}

export interface HolidayData {
  date: string; // YYYY-MM-DD
  name: string;
}

export type HolidaysMap = Record<string, string>; // date string -> name

export interface AppState {
  members: Member[];
  tasks: Task[];
  aiAgentUrl: string;
  startDate: Date;
  scheduledTasks: ScheduledTask[];
  holidays: HolidaysMap;
  isGenerating: boolean;
  activeTab: 'settings' | 'schedule';
}