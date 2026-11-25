import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

export const fetchCareersMeta = createAsyncThunk(
  'careersMeta/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/careers/meta')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const careersMetaSlice = createSlice({
  name: 'careersMeta',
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
      .addCase(fetchCareersMeta.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCareersMeta.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.order = action.payload?.order || []
        state.title = action.payload?.title || ''
        state.publishStatus = action.payload?.status || 'published'
      })
      .addCase(fetchCareersMeta.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load careers meta'
        state.order = []
      })
  },
})

export default careersMetaSlice.reducer

export const selectCareersOrder = (state) => state.careersMeta.order
export const selectCareersMetaStatus = (state) => state.careersMeta.status
export const selectCareersMetaError = (state) => state.careersMeta.error
