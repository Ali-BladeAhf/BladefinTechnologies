import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchContentByKey } from '../contentSlice'

export const fetchCmsLegalDocument = createAsyncThunk(
  'cmsLegal/fetch',
  async (key, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get(`/content/${key}`)
      return { key, doc: data.data }
    } catch (err) {
      return rejectWithValue({ key, message: err.message })
    }
  }
)

export const saveCmsLegalDocument = createAsyncThunk(
  'cmsLegal/save',
  async ({ key, title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/content/${key}`, {
        key,
        title,
        data,
        status,
      })
      dispatch(fetchContentByKey(key))
      return { key, doc: res.data, message: res.message }
    } catch (err) {
      return rejectWithValue({ key, message: err.message })
    }
  }
)

const initialState = {
  byKey: {},
  statusByKey: {},
  saveStatus: 'idle',
  error: null,
}

const cmsLegalSlice = createSlice({
  name: 'cmsLegal',
  initialState,
  reducers: {
    clearCmsLegalError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsLegalDocument.pending, (state, action) => {
        const key = action.meta.arg
        state.statusByKey[key] = 'loading'
        state.error = null
      })
      .addCase(fetchCmsLegalDocument.fulfilled, (state, action) => {
        const { key, doc } = action.payload
        state.statusByKey[key] = 'succeeded'
        state.byKey[key] = doc
      })
      .addCase(fetchCmsLegalDocument.rejected, (state, action) => {
        const key = action.payload?.key || action.meta.arg
        state.statusByKey[key] = 'failed'
        state.error = action.payload?.message || 'Failed to load legal document'
      })
      .addCase(saveCmsLegalDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsLegalDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.byKey[action.payload.key] = action.payload.doc
      })
      .addCase(saveCmsLegalDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload?.message || 'Failed to save legal document'
      })
  },
})

export const { clearCmsLegalError } = cmsLegalSlice.actions
export default cmsLegalSlice.reducer

export const selectCmsLegalDoc = (key) => (state) => state.cmsLegal.byKey[key] ?? null
export const selectCmsLegalStatus = (key) => (state) =>
  state.cmsLegal.statusByKey[key] || 'idle'
export const selectCmsLegalSaveStatus = (state) => state.cmsLegal.saveStatus
export const selectCmsLegalError = (state) => state.cmsLegal.error
