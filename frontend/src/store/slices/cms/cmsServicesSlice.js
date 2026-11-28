import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import cmsAxios from '../../api/cmsAxios'
import { fetchServices } from '../servicesSlice'

export const fetchCmsServices = createAsyncThunk(
  'cmsServices/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.get('/services', {
        params: { status: 'all' },
      })
      return data.data || []
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const updateCmsService = createAsyncThunk(
  'cmsServices/update',
  async ({ id, data: body }, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.put(`/services/${id}`, body)
      await dispatch(fetchCmsServices())
      dispatch(fetchServices())
      return { data: data.data, message: data.message }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

const initialState = {
  items: [],
  status: 'idle',
  saveStatus: 'idle',
  error: null,
}

const cmsServicesSlice = createSlice({
  name: 'cmsServices',
  initialState,
  reducers: {
    clearCmsServicesError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsServices.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCmsServices.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchCmsServices.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load services'
      })
      .addCase(updateCmsService.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(updateCmsService.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(updateCmsService.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to save service'
      })
  },
})

export const { clearCmsServicesError } = cmsServicesSlice.actions
export default cmsServicesSlice.reducer

export const selectCmsServices = (state) => state.cmsServices.items
export const selectCmsServicesStatus = (state) => state.cmsServices.status
export const selectCmsServicesSaveStatus = (state) => state.cmsServices.saveStatus
export const selectCmsServicesError = (state) => state.cmsServices.error
