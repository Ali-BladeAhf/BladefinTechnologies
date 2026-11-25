import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

export const fetchIndustriesMeta = createAsyncThunk(
  'industriesMeta/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/industries/meta')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const industriesMetaSlice = createSlice({
  name: 'industriesMeta',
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
      .addCase(fetchIndustriesMeta.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchIndustriesMeta.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.order = action.payload?.order || []
        state.title = action.payload?.title || ''
        state.publishStatus = action.payload?.status || 'published'
      })
      .addCase(fetchIndustriesMeta.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load industries meta'
        state.order = []
      })
  },
})

export default industriesMetaSlice.reducer

export const selectIndustriesOrder = (state) => state.industriesMeta.order
export const selectIndustriesMetaStatus = (state) => state.industriesMeta.status
export const selectIndustriesMetaError = (state) => state.industriesMeta.error
