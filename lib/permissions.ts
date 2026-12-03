import type { Role } from "@prisma/client"

export const Permissions = {
  canManageEvents: (role: Role) => role === "MAINTAINER" || role === "ADMIN",

  canViewEventRegistrations: (role: Role) => role === "MAINTAINER" || role === "ADMIN",

  canExportEventRegistrations: (role: Role) => role === "MAINTAINER" || role === "ADMIN",

  canCheckInAttendees: (role: Role) => role === "MAINTAINER" || role === "ADMIN",

  canDeleteEvents: (role: Role) => role === "ADMIN",

  canManageTeam: (role: Role) => role === "MAINTAINER" || role === "ADMIN",

  canManageBlog: (role: Role) => role === "MAINTAINER" || role === "ADMIN",

  canManageUsers: (role: Role) => role === "ADMIN",

  canManageRoles: (role: Role) => role === "ADMIN",
}
