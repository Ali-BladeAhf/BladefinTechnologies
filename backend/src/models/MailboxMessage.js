import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    address: { type: String, default: '' },
  },
  { _id: false },
)

const mailboxMessageSchema = new mongoose.Schema(
  {
    uid: { type: Number, required: true },
    messageId: { type: String, default: '', index: true },
    folder: {
      type: String,
      enum: ['inbox', 'sent', 'drafts', 'archive', 'trash', 'spam'],
      required: true,
      index: true,
    },
    mailboxPath: { type: String, default: '' },
    mailbox: { type: String, default: '' },
    mailboxOwner: { type: String, default: 'HR' },
    provider: {
      type: String,
      enum: ['gmail', 'microsoft', 'imap', 'smtp'],
      default: 'gmail',
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound', 'draft'],
      default: 'inbound',
    },
    from: { type: addressSchema, default: () => ({}) },
    to: { type: [addressSchema], default: [] },
    cc: { type: [addressSchema], default: [] },
    subject: { type: String, default: '(no subject)' },
    snippet: { type: String, default: '' },
    text: { type: String, default: '' },
    html: { type: String, default: '' },
    date: { type: Date, default: Date.now, index: true },
    flags: { type: [String], default: [] },
    seen: { type: Boolean, default: false },
    inReplyTo: { type: String, default: '' },
    references: { type: [String], default: [] },
    attachments: {
      type: [
        {
          filename: { type: String, default: '' },
          contentType: { type: String, default: 'application/octet-stream' },
          size: { type: Number, default: 0 },
          url: { type: String, default: '' },
          source: {
            type: String,
            enum: ['imap', 'application', 'compose'],
            default: 'imap',
          },
        },
      ],
      default: [],
    },
    linkedLeadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
  },
  { timestamps: true },
)

mailboxMessageSchema.index({ folder: 1, uid: 1 }, { unique: true })
mailboxMessageSchema.index({ subject: 'text', 'from.address': 'text', 'from.name': 'text' })

export default mongoose.model('MailboxMessage', mailboxMessageSchema)
