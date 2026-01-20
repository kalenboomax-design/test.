
export enum UserRole {
  STUDENT = 'STUDENT',
  STAFF = 'STAFF'
}

export enum IssueStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED'
}

export enum IssueCategory {
  ELECTRIC = 'ELECTRIC',
  WATER = 'WATER',
  FURNITURE = 'FURNITURE',
  IT = 'IT',
  BUILDING = 'BUILDING',
  OTHER = 'OTHER'
}

export enum UrgencyLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  location: string;
  category: IssueCategory;
  urgency: UrgencyLevel;
  status: IssueStatus;
  imageUrl?: string;
  reportedAt: Date;
  updatedAt: Date;
  reporterName?: string;
  aiAnalysis?: string;
}

export interface AIAnalysisResult {
  title: string;
  description: string;
  category: IssueCategory;
  urgency: UrgencyLevel;
  reasoning: string;
}

export enum Language {
  TH = 'TH',
  EN = 'EN'
}

export enum Theme {
  LIGHT = 'LIGHT',
  DARK = 'DARK'
}
