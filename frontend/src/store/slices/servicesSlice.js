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
  },
  {
    condition: (slug, { getState }) => {
      const services = getState().services
      if (!slug) return false
      if (services.currentSlug === slug && services.currentStatus === 'loading') {
        return false
      }
      if (
        services.currentSlug === slug &&
        services.currentStatus === 'succeeded' &&
        services.current
      ) {
        return false
      }
      const fromList = (services.items || []).find((item) => item?.slug === slug)
      if (fromList?.overview) return false
      return true
    },
  }
)

const initialState = {
  items: [],
  current: null,
  currentSlug: null,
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
      state.currentSlug = null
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
      .addCase(fetchServiceBySlug.pending, (state, action) => {
        state.currentStatus = 'loading'
        state.currentSlug = action.meta.arg
        state.error = null
      })
      .addCase(fetchServiceBySlug.fulfilled, (state, action) => {
        if (action.meta.arg !== state.currentSlug) return
        state.currentStatus = 'succeeded'
        state.current = action.payload
      })
      .addCase(fetchServiceBySlug.rejected, (state, action) => {
        if (action.meta.arg !== state.currentSlug) return
        state.currentStatus = 'failed'
        state.current = null
        state.error = action.payload || 'Failed to load service'
      })
  },
})

export const { clearCurrentService } = servicesSlice.actions
export default servicesSlice.reducer
