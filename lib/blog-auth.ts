import "server-only"

import { auth } from "@/lib/auth"
import { Permissions } from "@/lib/permissions"

export async function getBlogEditor() {
  const session = await auth()
  const user = session?.user

  if (!user?.id || !Permissions.canManageBlog(user.role)) {
    return null
  }

  return { id: user.id, name: user.name, role: user.role }
}
