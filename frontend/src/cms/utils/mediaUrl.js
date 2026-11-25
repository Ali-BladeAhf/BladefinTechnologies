export { resolveMediaUrl } from '../../lib/mediaUrl'
import cmsAxios from '../../store/api/cmsAxios'

export async function uploadCmsMedia(file, folder = 'home') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)

  const { data } = await cmsAxios.post('/media', formData, {
    headers: { 'Content-Type': undefined },
    timeout: 60000,
  })

  const relativeUrl = data?.data?.url
  if (!relativeUrl) {
    throw new Error(data?.message || 'Upload failed')
  }
  return relativeUrl
}
