export type RoleName = 'superadmin' | 'admin' | 'teacher' | 'student';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: RoleName;
  avatarUrl: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
