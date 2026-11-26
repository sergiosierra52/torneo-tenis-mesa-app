/*
  Roles del sistema (deben coincidir con la tabla "roles").

  administrador → control total (usuarios, jugadores, categorías,
                  torneos, auditoría, respaldos)
  usuario       → solo consulta (categorías, jugadores, torneos)
*/
export const ROLES = {
  ADMIN: 'administrador',
  USUARIO: 'usuario'
};

export const TODOS_LOS_ROLES = Object.values(ROLES);
