/*
  Roles del sistema (deben coincidir con la tabla "roles").

  administrador → control total (usuarios, jugadores, categorías,
                  torneos, auditoría, respaldos)
  usuario       → jugador: consulta todo y anota los resultados de sus
                  propios partidos (POST /api/torneos/:id/resultados)
*/
export const ROLES = {
  ADMIN: 'administrador',
  USUARIO: 'usuario'
};

export const TODOS_LOS_ROLES = Object.values(ROLES);
