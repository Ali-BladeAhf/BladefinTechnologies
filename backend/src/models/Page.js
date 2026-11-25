import mongoose from 'mongoose'

const seoSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    ogImage: String,
  },
  { _id: false }
)

const pageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    template: {
      type: String,
      enum: [
        'home',
        'about',
        'service',
        'industries',
        'work',
        'careers',
        'contact',
        'legal',
        'custom',
      ],
      default: 'custom',
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    sections: {
      type: [
        {
          key: { type: String, required: true },
          type: { type: String, required: true },
          data: { type: mongoose.Schema.Types.Mixed, default: {} },
          order: { type: Number, default: 0 },
          isVisible: { type: Boolean, default: true },
        },
      ],
      default: [],
    },
    seo: { type: seoSchema, default: {} },
    publishedAt: Date,
  },
  { timestamps: true }
)

export default mongoose.model('Page', pageSchema)
