'use client'

import { use } from 'react'
import RolePermissionsManager from '../../../../cms/components/access/RolePermissionsManager'

export default function RolePermissionsPage({ params }) {
  const resolved = use(params)
  return <RolePermissionsManager roleId={resolved.id} />
}
