import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

export const fetchContactMeta = createAsyncThunk(
  'contactMeta/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/contact/meta')
      return data.data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const contactMetaSlice = createSlice({
  name: 'contactMeta',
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
      .addCase(fetchContactMeta.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchContactMeta.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.order = action.payload?.order || []
        state.title = action.payload?.title || ''
        state.publishStatus = action.payload?.status || 'published'
      })
      .addCase(fetchContactMeta.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load contact meta'
        state.order = []
      })
  },
})

export default contactMetaSlice.reducer

export const selectContactOrder = (state) => state.contactMeta.order
export const selectContactMetaStatus = (state) => state.contactMeta.status
export const selectContactMetaError = (state) => state.contactMeta.error
