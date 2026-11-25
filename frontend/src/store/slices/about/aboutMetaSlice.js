import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

export const fetchAboutMeta = createAsyncThunk(
  'aboutMeta/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/about/meta')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const aboutMetaSlice = createSlice({
  name: 'aboutMeta',
  initialState: {
    order: [],
    title: '',
    publishStatus: 'published',
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAboutMeta.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchAboutMeta.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.order = action.payload?.order || []
        state.title = action.payload?.title || ''
        state.publishStatus = action.payload?.status || 'published'
      })
      .addCase(fetchAboutMeta.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load about meta'
        state.order = []
      })
  },
})

export default aboutMetaSlice.reducer

export const selectAboutOrder = (state) => state.aboutMeta.order
export const selectAboutMetaStatus = (state) => state.aboutMeta.status
export const selectAboutMetaError = (state) => state.aboutMeta.error
