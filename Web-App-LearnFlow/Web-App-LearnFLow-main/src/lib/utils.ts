import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ROLE_DASHBOARD_ROUTES: Record<string, string> = {
  super_admin: "/super-admin",
  department_admin: "/department-admin",
  instructor: "/instructor/home",
  admin: "/admin",
  student: "/student/dashboard",
};

/** Return the landing dashboard route for a given user role. */
export function getDashboardRoute(role?: string | null): string {
  if (!role) return "/";
  return ROLE_DASHBOARD_ROUTES[role] ?? "/";
}
