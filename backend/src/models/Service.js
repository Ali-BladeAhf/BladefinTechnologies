import mongoose from 'mongoose'

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    eyebrow: String,
    titleInk: String,
    titleAccent: String,
    summary: String,
    text: String,
    ctaLabel: { type: String, default: 'Get in touch' },
    path: String,
    logo: {
      src: String,
      alt: String,
    },
    icon: { type: String, default: '' },
    heroImage: {
      src: String,
      alt: String,
    },
    panelImage: String,
    signals: [
      {
        label: String,
        detail: String,
      },
    ],
    overview: { type: mongoose.Schema.Types.Mixed, default: {} },
    delivery: { type: mongoose.Schema.Types.Mixed, default: {} },
    approach: { type: mongoose.Schema.Types.Mixed, default: {} },
    order: { type: Number, default: 0 },
    legacyId: { type: String },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
    },
  },
  { timestamps: true }
)

export default mongoose.model('Service', serviceSchema)
