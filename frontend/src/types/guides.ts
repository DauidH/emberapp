export interface Guide {
  id: number;
  categoryId: number;
  categoryName?: string;
  title: string;
  description: string | null;
  driveFileId: string;
  fileName: string;
  mimeType: string;
  webViewLink: string | null;
  downloadLink: string | null;
  thumbnailLink: string | null;
  sizeBytes: number | null;
  sortOrder: number;
  isActive: boolean;
  syncedAt: string | null;
  createdAt: string;
}

export interface GuideCategory {
  id: number;
  type: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  iconUrl: string | null;
  driveFolderId: string | null;
  driveSubmissionsFolderId: string | null;
}

export interface Submission {
  id: number;
  guideId: number;
  guideTitle?: string;
  studentId: number;
  studentName?: string;
  attemptNumber: number;
  fileName: string | null;
  webViewLink: string | null;
  status: string;
  submittedAt: string;
  grade: {
    score: number;
    maxScore: number;
    gradedAt: string;
  } | null;
  comments?: SubmissionComment[];
}

export interface SubmissionComment {
  id: number;
  body: string;
  createdAt: string;
  author: { id: number; name: string };
}

export interface ClassRoom {
  id: number;
  name: string;
  description: string | null;
  guideCategoryId: number | null;
  guideCategoryName: string | null;
  teacher: { id: number; name: string; email: string };
  studentCount: number;
  isActive: boolean;
}

export interface ClassStudent {
  id: number;
  name: string;
  email: string;
}

export interface AppUser {
  id: number;
  email: string;
  name: string;
  role: string;
}
