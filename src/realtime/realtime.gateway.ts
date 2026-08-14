// Gateway temps réel écrite avec l'aide d'un assistant IA
import { Injectable } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { firebaseAuth, firestore } from '../config/firebase.config';
import { RealtimeService } from './realtime.service';

@WebSocketGateway({
  cors: { origin: '*' },
})
@Injectable()
export class RealtimeGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly realtimeService: RealtimeService) {}

  // quand le serveur socket.io est pret on le met a disposition du service d'emission
  afterInit(server: Server) {
    this.realtimeService.setServer(server);
  }

  // a la connexion on verifie le token firebase fourni dans le handshake
   handleConnection(client: Socket) {
    const token = client.handshake.auth?.token as string | undefined;

    if (!token) {
      client.disconnect(true);
      return;
    }

    // on garde la promesse pour la reutiliser dans les handlers ci-dessous
    const pendingAuth = firebaseAuth.verifyIdToken(token);
    client.data.pendingAuth = pendingAuth;

    pendingAuth
      .then((user) => {
        client.data.user = user;
      })
      .catch(() => {
        client.disconnect(true);
      });
  }

  // un client rejoint la room d'un board pour recevoir les mises a jour en direct
  @SubscribeMessage('board:join')
  async handleJoinBoard(client: Socket, payload: { boardId: string }) {
    const user = await client.data.pendingAuth;
    if (!user) {
      return;
    }

    const boardDoc = await firestore
      .collection('boards')
      .doc(payload.boardId)
      .get();
    const board = boardDoc.data();
    const memberIds: string[] = board?.memberIds ?? [];

    // on refuse la connexion a la room si l'utilisateur n'est pas membre du board
    if (!memberIds.includes(user.uid)) {
      client.emit('board:error', { message: 'Access denied to this board' });
      return;
    }

    await client.join(`board:${payload.boardId}`);
    client.emit('board:joined', { boardId: payload.boardId });
  }

  @SubscribeMessage('board:leave')
  async handleLeaveBoard(client: Socket, payload: { boardId: string }) {
   await  client.leave(`board:${payload.boardId}`);
  }
}
