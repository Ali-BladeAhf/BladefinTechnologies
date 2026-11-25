import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../../api/publicAxios'

/**
 * Factory for public about section slices.
 * Each section fetches its own Mongo collection via GET /api/about/:sectionKey.
 */
export function createAboutSectionSlice(name, sectionKey) {
  const fetchSection = createAsyncThunk(
    `${name}/fetch`,
    async (_, { rejectWithValue }) => {
      try {
        const { data } = await publicAxios.get(`/about/${sectionKey}`)
        return data.data
      } catch (err) {
        return rejectWithValue(err.message)
      }
    }
  )

  const slice = createSlice({
    name,
    initialState: {
      data: null,
      enabled: false,
      status: 'idle',
      error: null,
    },
    reducers: {
      clearSection(state) {
        state.data = null
        state.enabled = false
        state.status = 'idle'
        state.error = null
      },
    },
    extraReducers: (builder) => {
      builder
        .addCase(fetchSection.pending, (state) => {
          state.status = 'loading'
          state.error = null
        })
        .addCase(fetchSection.fulfilled, (state, action) => {
          const section = action.payload ?? null
          state.status = 'succeeded'
          state.data = section
          state.enabled = Boolean(section && section.enabled !== false)
          state.error = null
        })
        .addCase(fetchSection.rejected, (state, action) => {
          state.status = 'failed'
          state.error = action.payload || `Failed to load ${sectionKey}`
          state.data = null
          state.enabled = false
        })
    },
  })

  return { slice, fetchSection }
}
