let uid = 0

export function toAnnotationJson(filename, content) {
  return {
    filename,
    content: content.replace(/\r\n?/g, '\n').replace(/\t/g, ' '),
    indexes: {},
  }
}

export function isValidAnnotationJson(v) {
  return Boolean(v && typeof v === 'object' && typeof v.filename === 'string' && typeof v.content === 'string' && typeof v.indexes === 'object')
}

export function createEntity({ semantic, begin, end, attrs = {} }) {
  uid += 1
  return {
    id: `ent-${Date.now()}-${uid}`,
    semantic,
    umlsConcepts: [],
    begin,
    end,
    type: 'Entity',
    attrs,
  }
}

export function addEntityToIndexes(indexes, entity) {
  const key = String(entity.begin)
  if (!indexes[key]) indexes[key] = {}
  if (!indexes[key].Entity) indexes[key].Entity = []
  indexes[key].Entity.push(entity)
}

export function getAllEntities(indexes) {
  const out = []
  Object.values(indexes || {}).forEach((bucket) => {
    if (bucket.Entity) out.push(...bucket.Entity)
  })
  return out
}

export function removeEntity(indexes, entityId) {
  Object.keys(indexes).forEach((key) => {
    const bucket = indexes[key]
    if (!bucket.Entity) return
    bucket.Entity = bucket.Entity.filter((e) => e.id !== entityId)
  })
}

export function countRelations(indexes) {
  let count = 0
  Object.values(indexes || {}).forEach((bucket) => {
    count += bucket.Relation?.length || 0
  })
  return count
}

export function mergeAttrsWithSchema(defaultAttrs, rawAttrs) {
  const attrs = {}
  defaultAttrs.forEach((a) => {
    attrs[a.name] = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      attrKey: a.name,
      annotationValue: a.default_value ?? '',
      attrType: a.value_type,
      values: a.values || [],
      attrIcon: '',
      attrValue: '',
    }
  })

  Object.entries(rawAttrs || {}).forEach(([k, v]) => {
    attrs[k] = v
  })

  return attrs
}
