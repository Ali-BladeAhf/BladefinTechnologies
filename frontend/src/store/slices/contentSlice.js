import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../api/publicAxios'
import cmsAxios from '../api/cmsAxios'

/** Public reads for non-home content documents. */
export const fetchContentByKey = createAsyncThunk(
  'content/fetchByKey',
  async (key, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get(`/content/${key}`)
      return { key, doc: data.data }
    } catch (err) {
      return rejectWithValue({ key, message: err.message })
    }
  }
)

export const fetchSiteContent = createAsyncThunk(
  'content/fetchSiteBundle',
  async (_, { rejectWithValue }) => {
    try {
      const keys = [
        'location',
        'legal-faq',
        'legal-privacy',
        'legal-terms',
        'legal-cookies',
      ]
      const results = await Promise.all(
        keys.map(async (key) => {
          try {
            const { data } = await publicAxios.get(`/content/${key}`)
            return [key, data.data]
          } catch {
            return [key, null]
          }
        })
      )
      return Object.fromEntries(results.filter(([, doc]) => doc))
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

/** CMS writes for non-home keyed documents. */
export const saveContentDocument = createAsyncThunk(
  'content/saveDocument',
  async ({ key, title, data, status = 'published' }, { rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/content/${key}`, {
        key,
        title,
        data,
        status,
      })
      return { key, doc: res.data }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const initialState = {
  byKey: {},
  keyStatus: {},
  status: 'idle',
  saveStatus: 'idle',
  error: null,
}

const contentSlice = createSlice({
  name: 'content',
  initialState,
  reducers: {
    clearContentError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSiteContent.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchSiteContent.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.byKey = { ...state.byKey, ...action.payload }
      })
      .addCase(fetchSiteContent.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load content'
      })
      .addCase(fetchContentByKey.pending, (state, action) => {
        state.keyStatus[action.meta.arg] = 'loading'
      })
      .addCase(fetchContentByKey.fulfilled, (state, action) => {
        state.byKey[action.payload.key] = action.payload.doc
        state.keyStatus[action.payload.key] = 'succeeded'
      })
      .addCase(fetchContentByKey.rejected, (state, action) => {
        const key = action.payload?.key || action.meta.arg
        if (key) state.keyStatus[key] = 'failed'
      })
      .addCase(saveContentDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveContentDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.byKey[action.payload.key] = action.payload.doc
        state.keyStatus[action.payload.key] = 'succeeded'
      })
      .addCase(saveContentDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save content'
      })
  },
})

export const { clearContentError } = contentSlice.actions
export default contentSlice.reducer

export const selectContentData = (key) => (state) =>
  state.content.byKey[key]?.data ?? null

export const selectContentDoc = (key) => (state) =>
  state.content.byKey[key] ?? null

export const selectContentKeyStatus = (key) => (state) =>
  state.content.keyStatus?.[key] || (state.content.byKey[key] ? 'succeeded' : 'idle')
