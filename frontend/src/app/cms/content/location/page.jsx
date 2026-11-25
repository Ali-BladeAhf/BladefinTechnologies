import { redirect } from 'next/navigation'

export const metadata = {
  title: 'Contact',
}

export default function Page() {
  redirect('/cms/content/contact')
}
