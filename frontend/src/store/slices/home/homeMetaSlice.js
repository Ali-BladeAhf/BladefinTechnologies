import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

export const fetchHomeMeta = createAsyncThunk(
  'homeMeta/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/home/meta')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const homeMetaSlice = createSlice({
  name: 'homeMeta',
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
      .addCase(fetchHomeMeta.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchHomeMeta.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.order = action.payload?.order || []
        state.title = action.payload?.title || ''
        state.publishStatus = action.payload?.status || 'published'
      })
      .addCase(fetchHomeMeta.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load home meta'
        state.order = []
      })
  },
})

export default homeMetaSlice.reducer

export const selectHomeOrder = (state) => state.homeMeta.order
export const selectHomeMetaStatus = (state) => state.homeMeta.status
export const selectHomeMetaError = (state) => state.homeMeta.error
