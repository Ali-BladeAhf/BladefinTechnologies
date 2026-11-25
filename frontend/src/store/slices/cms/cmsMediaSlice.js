import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'

export const fetchCmsMedia = createAsyncThunk(
  'cmsMedia/fetchAll',
  async (query = {}, { rejectWithValue }) => {
    try {
      const params = {}
      const q = String(query.q || '').trim()
      const folder = String(query.folder || '').trim()
      if (q) params.q = q
      if (folder && folder !== 'all') params.folder = folder
      const { data } = await cmsAxios.get('/media', { params })
      return { items: data.data || [], query: { ...query } }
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
      await dispatch(fetchCmsMedia(query))
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const updateCmsMediaItem = createAsyncThunk(
  'cmsMedia/update',
  async ({ id, data: body }, { dispatch, getState, rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.put(`/media/${id}`, body)
      const query = getState().cmsMedia.query || {}
      await dispatch(fetchCmsMedia(query))
      return data.data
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
  query: {},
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
        state.query = action.payload.query || {}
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
