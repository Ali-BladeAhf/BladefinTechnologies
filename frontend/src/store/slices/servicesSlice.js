import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../api/publicAxios'

export const fetchServices = createAsyncThunk(
  'services/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/services')
      return data.data || []
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const fetchServiceBySlug = createAsyncThunk(
  'services/fetchBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get(`/services/${slug}`)
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const initialState = {
  items: [],
  current: null,
  status: 'idle',
  currentStatus: 'idle',
  error: null,
}

const servicesSlice = createSlice({
  name: 'services',
  initialState,
  reducers: {
    clearCurrentService(state) {
      state.current = null
      state.currentStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchServices.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchServices.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load services'
      })
      .addCase(fetchServiceBySlug.pending, (state) => {
        state.currentStatus = 'loading'
        state.error = null
      })
      .addCase(fetchServiceBySlug.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded'
        state.current = action.payload
      })
      .addCase(fetchServiceBySlug.rejected, (state, action) => {
        state.currentStatus = 'failed'
        state.current = null
        state.error = action.payload || 'Failed to load service'
      })
  },
})

export const { clearCurrentService } = servicesSlice.actions
export default servicesSlice.reducer
