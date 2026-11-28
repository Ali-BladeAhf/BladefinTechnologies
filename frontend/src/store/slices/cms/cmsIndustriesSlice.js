import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchIndustriesPage } from '../industries/fetchIndustriesPage'

export const fetchCmsIndustries = createAsyncThunk(
  'cmsIndustries/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/industries')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsIndustriesDocument = createAsyncThunk(
  'cmsIndustries/saveDocument',
  async ({ title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put('/industries', {
        title,
        status,
        data,
      })
      dispatch(fetchIndustriesPage())
      return { data: res.data, message: res.message }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsIndustriesSection = createAsyncThunk(
  'cmsIndustries/saveSection',
  async ({ sectionId, section }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/industries/${sectionId}`, {
        section,
      })
      dispatch(fetchIndustriesPage())
      const page = await cmsAxios.get('/industries')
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

const cmsIndustriesSlice = createSlice({
  name: 'cmsIndustries',
  initialState,
  reducers: {
    clearCmsIndustriesError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsIndustries.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsIndustries.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(fetchCmsIndustries.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load CMS industries'
      })
      .addCase(saveCmsIndustriesDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsIndustriesDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload?.data ?? action.payload
        state.data = action.payload?.data ?? action.payload
      })
      .addCase(saveCmsIndustriesDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save industries'
      })
      .addCase(saveCmsIndustriesSection.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsIndustriesSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload.page
        state.data = action.payload.page
      })
      .addCase(saveCmsIndustriesSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save section'
      })
  },
})

export const { clearCmsIndustriesError } = cmsIndustriesSlice.actions
export default cmsIndustriesSlice.reducer

export const selectCmsIndustriesData = (state) => state.cmsIndustries.data
export const selectCmsIndustriesStatus = (state) => state.cmsIndustries.status
export const selectCmsIndustriesSaveStatus = (state) => state.cmsIndustries.saveStatus
export const selectCmsIndustriesError = (state) => state.cmsIndustries.error
