import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'

const DEFAULT_LIMIT = 24

export const fetchCmsMedia = createAsyncThunk(
  'cmsMedia/fetchAll',
  async (query = {}, { rejectWithValue }) => {
    try {
      const params = {}
      const q = String(query.q || '').trim()
      const folder = String(query.folder || '').trim()
      const page = Math.max(1, Number.parseInt(String(query.page ?? 1), 10) || 1)
      const limit =
        Math.min(
          100,
          Math.max(
            1,
            Number.parseInt(String(query.limit ?? DEFAULT_LIMIT), 10) ||
              DEFAULT_LIMIT,
          ),
        ) || DEFAULT_LIMIT

      if (q) params.q = q
      if (folder && folder !== 'all') params.folder = folder
      params.page = page
      params.limit = limit

      const { data } = await cmsAxios.get('/media', { params })
      return {
        items: data.data || [],
        total: data.total ?? (data.data || []).length,
        page: data.page ?? page,
        limit: data.limit ?? limit,
        totalPages: data.totalPages ?? 1,
        stats: data.stats || {
          total: data.total ?? (data.data || []).length,
          uploads: (data.data || []).filter((item) => !item.referenced).length,
          siteAssets: (data.data || []).filter((item) => item.referenced)
            .length,
        },
        query: { q, folder: folder || 'all', page, limit },
      }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const uploadCmsMediaItem = createAsyncThunk(
  'cmsMedia/upload',
  async ({ file, folder = 'general', alt = '' }, { dispatch, getState, rejectWithValue }) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', folder)
      if (alt) formData.append('alt', alt)

      const { data } = await cmsAxios.post('/media', formData, {
        headers: { 'Content-Type': undefined },
        timeout: 60000,
      })

      const query = getState().cmsMedia.query || {}
      await dispatch(fetchCmsMedia({ ...query, page: 1 }))
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const updateCmsMediaItem = createAsyncThunk(
  'cmsMedia/update',
  async ({ id, data: body, file }, { dispatch, getState, rejectWithValue }) => {
    try {
      let response
      if (file) {
        const formData = new FormData()
        formData.append('file', file)
        if (body?.alt != null) formData.append('alt', body.alt)
        if (body?.folder != null) formData.append('folder', body.folder)
        response = await cmsAxios.put(`/media/${id}`, formData, {
          headers: { 'Content-Type': undefined },
          timeout: 60000,
        })
      } else {
        response = await cmsAxios.put(`/media/${id}`, body)
      }
      const query = getState().cmsMedia.query || {}
      await dispatch(fetchCmsMedia(query))
      return response.data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const deleteCmsMediaItem = createAsyncThunk(
  'cmsMedia/delete',
  async (id, { dispatch, getState, rejectWithValue }) => {
    try {
      await cmsAxios.delete(`/media/${id}`)
      const query = getState().cmsMedia.query || {}
      await dispatch(fetchCmsMedia(query))
      return id
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

const initialState = {
  items: [],
  query: { q: '', folder: 'all', page: 1, limit: DEFAULT_LIMIT },
  total: 0,
  page: 1,
  limit: DEFAULT_LIMIT,
  totalPages: 1,
  stats: { total: 0, uploads: 0, siteAssets: 0 },
  status: 'idle',
  saveStatus: 'idle',
  error: null,
}

const cmsMediaSlice = createSlice({
  name: 'cmsMedia',
  initialState,
  reducers: {
    clearCmsMediaError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsMedia.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsMedia.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload.items
        state.query = action.payload.query || state.query
        state.total = action.payload.total
        state.page = action.payload.page
        state.limit = action.payload.limit
        state.totalPages = action.payload.totalPages
        state.stats = action.payload.stats
      })
      .addCase(fetchCmsMedia.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load media'
      })
      .addCase(uploadCmsMediaItem.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(uploadCmsMediaItem.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(uploadCmsMediaItem.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Upload failed'
      })
      .addCase(updateCmsMediaItem.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(updateCmsMediaItem.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(updateCmsMediaItem.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to update media'
      })
      .addCase(deleteCmsMediaItem.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(deleteCmsMediaItem.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(deleteCmsMediaItem.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to delete media'
      })
  },
})

export const { clearCmsMediaError } = cmsMediaSlice.actions
export default cmsMediaSlice.reducer

export const selectCmsMedia = (state) => state.cmsMedia.items
export const selectCmsMediaStatus = (state) => state.cmsMedia.status
export const selectCmsMediaSaveStatus = (state) => state.cmsMedia.saveStatus
export const selectCmsMediaError = (state) => state.cmsMedia.error
export const selectCmsMediaPage = (state) => state.cmsMedia.page
export const selectCmsMediaLimit = (state) => state.cmsMedia.limit
export const selectCmsMediaTotal = (state) => state.cmsMedia.total
export const selectCmsMediaTotalPages = (state) => state.cmsMedia.totalPages
export const selectCmsMediaStats = (state) => state.cmsMedia.stats
