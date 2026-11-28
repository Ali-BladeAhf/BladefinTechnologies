import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import publicAxios from '../api/publicAxios'
import cmsAxios from '../api/cmsAxios'

function buildCmsJobsParams(query = {}) {
  const params = {}
  const name = String(query.name || '').trim()
  const search = String(query.search || '').trim()
  if (name) params.name = name
  else if (search) params.search = search

  if (query.open === true || query.open === 'true') params.open = 'true'
  if (query.open === false || query.open === 'false') params.open = 'false'

  const clipStyle = Number(query.clipStyle)
  if (Number.isFinite(clipStyle) && clipStyle >= 1 && clipStyle <= 5) {
    params.clipStyle = clipStyle
  }

  return params
}

export const fetchOpenJobs = createAsyncThunk(
  'jobs/fetchOpen',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await publicAxios.get('/jobs', { params: { open: true } })
      return data.data || []
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const fetchCmsJobs = createAsyncThunk(
  'jobs/fetchCms',
  async (query = {}, { rejectWithValue }) => {
    try {
      const params = buildCmsJobsParams(query)
      const { data } = await cmsAxios.get('/jobs', { params })
      return { jobs: data.data || [], query: { ...query } }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

function refetchCmsJobs(dispatch, getState) {
  const query = getState().jobs.cmsQuery || {}
  return dispatch(fetchCmsJobs(query))
}

export const createCmsJob = createAsyncThunk(
  'jobs/createCms',
  async (payload, { dispatch, getState, rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.post('/jobs', payload)
      await refetchCmsJobs(dispatch, getState)
      dispatch(fetchOpenJobs())
      return data.data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message)
    }
  }
)

export const updateCmsJob = createAsyncThunk(
  'jobs/updateCms',
  async ({ id, data: body }, { dispatch, getState, rejectWithValue }) => {
    try {
      const { data } = await cmsAxios.put(`/jobs/${id}`, body)
      await refetchCmsJobs(dispatch, getState)
      dispatch(fetchOpenJobs())
      return data.data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message)
    }
  }
)

export const deleteCmsJob = createAsyncThunk(
  'jobs/deleteCms',
  async (id, { dispatch, getState, rejectWithValue }) => {
    try {
      await cmsAxios.delete(`/jobs/${id}`)
      await refetchCmsJobs(dispatch, getState)
      dispatch(fetchOpenJobs())
      return id
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message)
    }
  }
)

const initialState = {
  items: [],
  cmsItems: [],
  cmsQuery: {},
  status: 'idle',
  cmsStatus: 'idle',
  saveStatus: 'idle',
  error: null,
}

const jobsSlice = createSlice({
  name: 'jobs',
  initialState,
  reducers: {
    clearJobsError(state) {
      state.error = null
      state.saveStatus = 'idle'
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOpenJobs.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchOpenJobs.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchOpenJobs.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to load jobs'
        state.items = []
      })
      .addCase(fetchCmsJobs.pending, (state) => {
        state.cmsStatus = 'loading'
        state.error = null
      })
      .addCase(fetchCmsJobs.fulfilled, (state, action) => {
        state.cmsStatus = 'succeeded'
        state.cmsItems = action.payload.jobs
        state.cmsQuery = action.payload.query || {}
      })
      .addCase(fetchCmsJobs.rejected, (state, action) => {
        state.cmsStatus = 'failed'
        state.error = action.payload || 'Failed to load CMS jobs'
      })
      .addCase(createCmsJob.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(createCmsJob.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(createCmsJob.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to create job'
      })
      .addCase(updateCmsJob.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(updateCmsJob.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(updateCmsJob.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to update job'
      })
      .addCase(deleteCmsJob.pending, (state) => {
        state.saveStatus = 'loading'
        state.error = null
      })
      .addCase(deleteCmsJob.fulfilled, (state) => {
        state.saveStatus = 'succeeded'
      })
      .addCase(deleteCmsJob.rejected, (state, action) => {
        state.saveStatus = 'failed'
        state.error = action.payload || 'Failed to delete job'
      })
  },
})

export const { clearJobsError } = jobsSlice.actions
export default jobsSlice.reducer

export const selectOpenJobs = (state) => state.jobs.items
export const selectJobsStatus = (state) => state.jobs.status
export const selectCmsJobs = (state) => state.jobs.cmsItems
export const selectCmsJobsStatus = (state) => state.jobs.cmsStatus
export const selectJobsSaveStatus = (state) => state.jobs.saveStatus
export const selectJobsError = (state) => state.jobs.error
export const selectCmsJobsQuery = (state) => state.jobs.cmsQuery
