import Page from '../models/Page.js'

export async function listPages(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    if (req.query.template) filter.template = req.query.template

    const pages = await Page.find(filter).sort({ updatedAt: -1 }).lean()
    res.json({ success: true, count: pages.length, data: pages })
  } catch (err) {
    next(err)
  }
}

export async function getPageBySlug(req, res, next) {
  try {
    const page = await Page.findOne({ slug: req.params.slug }).lean()
    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' })
    }
    res.json({ success: true, data: page })
  } catch (err) {
    next(err)
  }
}

export async function createPage(req, res, next) {
  try {
    const page = await Page.create(req.body)
    res.status(201).json({ success: true, data: page })
  } catch (err) {
    next(err)
  }
}

export async function updatePage(req, res, next) {
  try {
    const page = await Page.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' })
    }
    res.json({ success: true, data: page })
  } catch (err) {
    next(err)
  }
}

export async function deletePage(req, res, next) {
  try {
    const page = await Page.findByIdAndDelete(req.params.id)
    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' })
    }
    res.json({ success: true, message: 'Page deleted' })
  } catch (err) {
    next(err)
  }
}
