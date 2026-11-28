import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchHomePage } from '../home/fetchHomePage'

export const fetchCmsHome = createAsyncThunk(
  'cmsHome/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/home')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsHomeDocument = createAsyncThunk(
  'cmsHome/saveDocument',
  async ({ title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put('/home', {
        title,
        status,
        data,
      })
      dispatch(fetchHomePage())
      return { data: res.data, message: res.message }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsHomeSection = createAsyncThunk(
  'cmsHome/saveSection',
  async ({ sectionId, section }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/home/${sectionId}`, {
        section,
      })
      dispatch(fetchHomePage())
      // Refetch assembled page so CMS draft stays in sync with order/sections
      const page = await cmsAxios.get('/home')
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

export const deleteCmsHomeSection = createAsyncThunk(
  'cmsHome/deleteSection',
  async ({ sectionId }, { dispatch, rejectWithValue }) => {
    try {
      await cmsAxios.delete(`/home/${sectionId}`)
      dispatch(fetchHomePage())
      const page = await cmsAxios.get('/home')
      return page.data.data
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

const cmsHomeSlice = createSlice({
  name: 'cmsHome',
  initialState,
  reducers: {
    clearCmsHomeError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsHome.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsHome.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(fetchCmsHome.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load CMS home'
      })
      .addCase(saveCmsHomeDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsHomeDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload?.data ?? action.payload
        state.data = action.payload?.data ?? action.payload
      })
      .addCase(saveCmsHomeDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save home'
      })
      .addCase(saveCmsHomeSection.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsHomeSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload.page
        state.data = action.payload.page
      })
      .addCase(saveCmsHomeSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save section'
      })
      .addCase(deleteCmsHomeSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(deleteCmsHomeSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to delete section'
      })
  },
})

export const { clearCmsHomeError } = cmsHomeSlice.actions
export default cmsHomeSlice.reducer

export const selectCmsHomeData = (state) => state.cmsHome.data
export const selectCmsHomeStatus = (state) => state.cmsHome.status
export const selectCmsHomeSaveStatus = (state) => state.cmsHome.saveStatus
export const selectCmsHomeError = (state) => state.cmsHome.error
