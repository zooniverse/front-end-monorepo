/**
 * PFE used checkboxes to allow multiple collection roles per user.
 * However, the roles are mutually exclusive and have a hierarchy - owner > collaborator > contributor > viewer.
 * Therefore, we need to determine the highest role a user has when multiple roles are assigned.
 * And going forward with FEM, we will only assign a single role per user.
 * Therefore, FEM uses radios in the user interface to select a single role per user. 
*/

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
