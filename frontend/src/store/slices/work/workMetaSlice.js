import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

export const fetchWorkMeta = createAsyncThunk(
  'workMeta/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/work/meta')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const workMetaSlice = createSlice({
  name: 'workMeta',
  initialState: {
    order: [],
    title: '',
    seo: {},
    publishStatus: 'published',
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkMeta.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchWorkMeta.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.order = action.payload?.order || []
        state.title = action.payload?.title || ''
        state.seo = action.payload?.seo || {}
        state.publishStatus = action.payload?.status || 'published'
      })
      .addCase(fetchWorkMeta.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load work meta'
        state.order = []
        state.seo = {}
      })
  },
})

export default workMetaSlice.reducer

export const selectWorkOrder = (state) => state.workMeta.order
export const selectWorkMetaStatus = (state) => state.workMeta.status
export const selectWorkMetaError = (state) => state.workMeta.error
export const selectWorkSeo = (state) => state.workMeta.seo
