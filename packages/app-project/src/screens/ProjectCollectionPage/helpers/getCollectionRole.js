const ROLES = ['owner', 'collaborator', 'contributor', 'viewer']

export function getHighestCollectionRole(roles) {
  return ROLES.find(name => roles?.includes(name)) ?? null
}

function getCollectionRole(collectionRoles, userId) {
  if (!userId) return null

  const userRole = collectionRoles?.find(role => role.links?.owner?.id === userId)
  return getHighestCollectionRole(userRole?.roles)
}

export default getCollectionRole
