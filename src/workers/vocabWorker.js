/* eslint-env worker */
import MiniSearch from 'minisearch'

let mini = null
let docs = []

self.onmessage = async (event) => {
  const { type, payload } = event.data

  if (type === 'index') {
    docs = payload.docs || []
    mini = new MiniSearch({
      fields: ['terms'],
      storeFields: ['concept_id', 'terms', 'description', 'vocabulary'],
      idField: 'uid',
      searchOptions: {
        prefix: true,
        fuzzy: 0.2,
      },
    })

    mini.addAll(docs)
    self.postMessage({ type: 'ready', payload: { size: docs.length } })
    return
  }

  if (type === 'search') {
    if (!mini) {
      self.postMessage({ type: 'searchResult', payload: { query: payload.query, results: [], total: 0, page: payload.page } })
      return
    }

    const size = payload.pageSize || 20
    const page = payload.page || 1
    const matches = payload.query ? mini.search(payload.query) : docs
    const total = matches.length
    const start = (page - 1) * size
    const rows = matches.slice(start, start + size)

    self.postMessage({
      type: 'searchResult',
      payload: {
        query: payload.query,
        page,
        pageSize: size,
        total,
        results: rows,
      },
    })
  }
}
