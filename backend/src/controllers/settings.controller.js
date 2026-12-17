import Setting from '../models/Setting.js'

/** Keys safe to expose on the public marketing site. */
const PUBLIC_SETTING_KEYS = new Set([
  'site_name',
  'site_logo',
  'site_favicon',
  'contact_emails',
  'contact_email',
  'contact_phones',
  'contact_phone',
  'phone',
  'social_links',
  'linkedin_url',
])

export async function listSettings(req, res, next) {
  try {
    const filter = {}
    if (req.query.group) filter.group = req.query.group

    // Anonymous callers only receive the public branding/contact allowlist.
    if (!req.user) {
      filter.key = { $in: [...PUBLIC_SETTING_KEYS] }
    }

    const settings = await Setting.find(filter)
      .sort({ group: 1, key: 1 })
      .lean()
    res.json({ success: true, count: settings.length, data: settings })
  } catch (err) {
    next(err)
  }
}

export async function upsertSetting(req, res, next) {
  try {
    const { key, value, group, label } = req.body
    if (!key) {
      return res.status(400).json({ success: false, message: 'key is required' })
    }

    const setting = await Setting.findOneAndUpdate(
      { key },
      { key, value, group, label },
      { new: true, upsert: true, runValidators: true },
    )

    res.json({ success: true, data: setting })
  } catch (err) {
    next(err)
  }
}

export async function deleteSetting(req, res, next) {
  try {
    const setting = await Setting.findOneAndDelete({ key: req.params.key })
    if (!setting) {
      return res.status(404).json({ success: false, message: 'Setting not found' })
    }
    res.json({ success: true, message: 'Setting deleted' })
  } catch (err) {
    next(err)
  }
}
