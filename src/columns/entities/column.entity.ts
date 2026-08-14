export interface Column {
  /** Identifiant unique de la colonne */
  id: string;
  /** Identifiant du tableau parent */
  boardId: string;
  /** Nom de la colonne */
  name: string;
  /** Position dans le tableau */
  order: number;
  /** Couleur d'affichage (hex) */
  color: string;
}
