import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchCareersPage } from '../careers/fetchCareersPage'

export const fetchCmsCareers = createAsyncThunk(
  'cmsCareers/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/careers')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsCareersDocument = createAsyncThunk(
  'cmsCareers/saveDocument',
  async ({ title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put('/careers', {
        title,
        status,
        data,
      })
      dispatch(fetchCareersPage())
      return res.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsCareersSection = createAsyncThunk(
  'cmsCareers/saveSection',
  async ({ sectionId, section }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/careers/${sectionId}`, {
        section,
      })
      dispatch(fetchCareersPage())
      const page = await cmsAxios.get('/careers')
      return {
        section: res.data,
        page: page.data.data,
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

const cmsCareersSlice = createSlice({
  name: 'cmsCareers',
  initialState,
  reducers: {
    clearCmsCareersError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsCareers.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsCareers.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(fetchCmsCareers.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load CMS careers'
      })
      .addCase(saveCmsCareersDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsCareersDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(saveCmsCareersDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save careers'
      })
      .addCase(saveCmsCareersSection.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsCareersSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload.page
        state.data = action.payload.page
      })
      .addCase(saveCmsCareersSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save section'
      })
  },
})

export const { clearCmsCareersError } = cmsCareersSlice.actions
export default cmsCareersSlice.reducer

export const selectCmsCareersData = (state) => state.cmsCareers.data
export const selectCmsCareersStatus = (state) => state.cmsCareers.status
export const selectCmsCareersSaveStatus = (state) => state.cmsCareers.saveStatus
export const selectCmsCareersError = (state) => state.cmsCareers.error
