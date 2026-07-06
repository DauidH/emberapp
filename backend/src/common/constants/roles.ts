export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

/** Roles visibles en listados del panel (el superadmin nunca aparece). */
export const VISIBLE_ROLES: RoleName[] = [
  ROLES.ADMIN,
  ROLES.TEACHER,
  ROLES.STUDENT,
];

export function isAdminRole(role: RoleName): boolean {
  return role === ROLES.ADMIN || role === ROLES.SUPERADMIN;
}

export function isStaffRole(role: RoleName): boolean {
  return isAdminRole(role) || role === ROLES.TEACHER;
}
