import * as actionTypes from '../actions/actionTypes'

const initialState = {
  queue: [],
}

export default function prefetchReducer(state = initialState, action) {
  switch (action.type) {
    case actionTypes.PREFETCH_CREDENTIALS_QUEUE: {
      // Add new credentials to the queue, avoiding duplicates
      const queue = state.queue.slice(0)
      action.payload.forEach((deviceId) => {
        if (!queue.includes(deviceId)) {
          queue.push(deviceId)
        }
      })
      return { ...state, queue }
    }

    case actionTypes.PREFETCH_CREDENTIALS_COMPLETE: {
      // Remove completed device from queue
      const { payload } = action

      // Handle clear-all case
      if (payload === '__CLEAR_ALL__') {
        return initialState
      }

      const queue = state.queue.filter(id => id !== payload)
      return { ...state, queue }
    }

    default:
      return state
  }
}
