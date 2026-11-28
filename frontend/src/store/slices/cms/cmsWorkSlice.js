import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchWorkPage } from '../work/fetchWorkPage'

export const fetchCmsWork = createAsyncThunk(
  'cmsWork/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/work')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsWorkDocument = createAsyncThunk(
  'cmsWork/saveDocument',
  async ({ title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put('/work', {
        title,
        status,
        data,
      })
      dispatch(fetchWorkPage())
      return { data: res.data, message: res.message }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsWorkSection = createAsyncThunk(
  'cmsWork/saveSection',
  async ({ sectionId, section }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/work/${sectionId}`, {
        section,
      })
      dispatch(fetchWorkPage())
      const page = await cmsAxios.get('/work')
      return {
        section: res.data,
        page: page.data.data,
        message: res.message,
      }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const initialState = {
  doc: null,
  data: null,
  status: 'idle',
  saveStatus: 'idle',
  error: null,
}

const cmsWorkSlice = createSlice({
  name: 'cmsWork',
  initialState,
  reducers: {
    clearCmsWorkError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsWork.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsWork.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(fetchCmsWork.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load CMS work'
      })
      .addCase(saveCmsWorkDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsWorkDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload?.data ?? action.payload
        state.data = action.payload?.data ?? action.payload
      })
      .addCase(saveCmsWorkDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save work'
      })
      .addCase(saveCmsWorkSection.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsWorkSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload.page
        state.data = action.payload.page
      })
      .addCase(saveCmsWorkSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save section'
      })
  },
})

export const { clearCmsWorkError } = cmsWorkSlice.actions
export default cmsWorkSlice.reducer

export const selectCmsWorkData = (state) => state.cmsWork.data
export const selectCmsWorkStatus = (state) => state.cmsWork.status
export const selectCmsWorkSaveStatus = (state) => state.cmsWork.saveStatus
export const selectCmsWorkError = (state) => state.cmsWork.error
