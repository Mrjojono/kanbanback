import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
  private server: Server | null = null;

  // le gateway injecte l'instance socket.io ici une fois le serveur démarre
  setServer(server: Server) {
    this.server = server;
  }

  // envoie un evenement a tous les clients connectes a la room du board
  emitToBoard(boardId: string, event: string, payload: unknown) {
    if (this.server) {
      this.server.to(`board:${boardId}`).emit(event, payload);
    }
  }
}
