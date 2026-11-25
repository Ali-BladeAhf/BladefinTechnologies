import Lead from '../models/Lead.js'

export async function createLead(req, res, next) {
  try {
    const lead = await Lead.create(req.body)
    res.status(201).json({ success: true, data: lead })
  } catch (err) {
    next(err)
  }
}

export async function listLeads(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    const leads = await Lead.find(filter).sort({ createdAt: -1 })
    res.json({ success: true, count: leads.length, data: leads })
  } catch (err) {
    next(err)
  }
}

export async function updateLead(req, res, next) {
  try {
    const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' })
    }
    res.json({ success: true, data: lead })
  } catch (err) {
    next(err)
  }
}
