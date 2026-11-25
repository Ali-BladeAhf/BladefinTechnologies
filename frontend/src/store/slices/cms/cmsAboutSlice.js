import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchAboutPage } from '../about/fetchAboutPage'

export const fetchCmsAbout = createAsyncThunk(
  'cmsAbout/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/about')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsAboutDocument = createAsyncThunk(
  'cmsAbout/saveDocument',
  async ({ title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put('/about', {
        title,
        status,
        data,
      })
      dispatch(fetchAboutPage())
      return res.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsAboutSection = createAsyncThunk(
  'cmsAbout/saveSection',
  async ({ sectionId, section }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/about/${sectionId}`, {
        section,
      })
      dispatch(fetchAboutPage())
      const page = await cmsAxios.get('/about')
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

const cmsAboutSlice = createSlice({
  name: 'cmsAbout',
  initialState,
  reducers: {
    clearCmsAboutError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsAbout.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsAbout.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(fetchCmsAbout.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load CMS about'
      })
      .addCase(saveCmsAboutDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsAboutDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(saveCmsAboutDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save about'
      })
      .addCase(saveCmsAboutSection.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsAboutSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload.page
        state.data = action.payload.page
      })
      .addCase(saveCmsAboutSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save section'
      })
  },
})

export const { clearCmsAboutError } = cmsAboutSlice.actions
export default cmsAboutSlice.reducer

export const selectCmsAboutData = (state) => state.cmsAbout.data
export const selectCmsAboutStatus = (state) => state.cmsAbout.status
export const selectCmsAboutSaveStatus = (state) => state.cmsAbout.saveStatus
export const selectCmsAboutError = (state) => state.cmsAbout.error
