import { RoleName } from '../../../common/constants/roles';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: RoleName;
  avatarUrl: string | null;
}

export interface JwtPayload {
  sub: number;
  email: string;
  role: RoleName;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
