import { redirect } from 'next/navigation'

export const metadata = {
  title: 'Users',
}

/** Users/RBAC is not part of this CMS — redirect away from the old stub. */
export default function Page() {
  redirect('/cms')
}
