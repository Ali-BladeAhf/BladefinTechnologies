import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchContactPage } from '../contact/fetchContactPage'
import { fetchContentByKey } from '../contentSlice'

export const fetchCmsContact = createAsyncThunk(
  'cmsContact/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/contact')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsContactDocument = createAsyncThunk(
  'cmsContact/saveDocument',
  async ({ title, data, status = 'published' }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put('/contact', {
        title,
        status,
        data,
      })
      dispatch(fetchContactPage())
      dispatch(fetchContentByKey('location'))
      return res.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const saveCmsContactSection = createAsyncThunk(
  'cmsContact/saveSection',
  async ({ sectionId, section }, { dispatch, rejectWithValue }) => {
    try {
      const { data: res } = await cmsAxios.put(`/contact/${sectionId}`, {
        section,
      })
      dispatch(fetchContactPage())
      if (sectionId === 'details') {
        dispatch(fetchContentByKey('location'))
      }
      const page = await cmsAxios.get('/contact')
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

const cmsContactSlice = createSlice({
  name: 'cmsContact',
  initialState,
  reducers: {
    clearCmsContactError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsContact.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsContact.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(fetchCmsContact.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load CMS contact'
      })
      .addCase(saveCmsContactDocument.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsContactDocument.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload
        state.data = action.payload
      })
      .addCase(saveCmsContactDocument.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save contact'
      })
      .addCase(saveCmsContactSection.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(saveCmsContactSection.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded'
        state.doc = action.payload.page
        state.data = action.payload.page
      })
      .addCase(saveCmsContactSection.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save section'
      })
  },
})

export const { clearCmsContactError } = cmsContactSlice.actions
export default cmsContactSlice.reducer

export const selectCmsContactData = (state) => state.cmsContact.data
export const selectCmsContactStatus = (state) => state.cmsContact.status
export const selectCmsContactSaveStatus = (state) => state.cmsContact.saveStatus
export const selectCmsContactError = (state) => state.cmsContact.error
