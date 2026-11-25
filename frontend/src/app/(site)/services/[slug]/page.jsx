import Service from '../../../../views/Service'

export async function generateMetadata({ params }) {
  const { slug } = await params
  const title = slug
    ?.split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

  return {
    title: title || 'Services',
  }
}

export default async function ServicePage({ params }) {
  const { slug } = await params
  return <Service slug={slug} />
}
