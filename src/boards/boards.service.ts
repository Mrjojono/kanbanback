import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { Board } from './entities/board.entity';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';

import { RealtimeService } from '../realtime/realtime.service';

import { ActivitiesService } from '../activities/activities.service';
import { EmailService } from '../email/email.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class BoardsService {
  private readonly collection = firestore.collection('boards');

  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly activitiesService: ActivitiesService,
    private readonly emailService: EmailService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
  ) {}


  /**
   * Crée un nouveau tableau
   * @param dto : données du tableau à créer
   * @param ownerId : id de l'utilisateur qui crée le tableau
   * @returns Board créé
   */
  async create(dto: CreateBoardDto, ownerId: string): Promise<Board> {
    const now = Timestamp.now();
    const docRef = this.collection.doc();

    const board: Omit<Board, 'id'> & { id: string; createdAt: any; updatedAt: any } = {
      id: docRef.id,
      name: dto.name,
      description: dto.description ?? '',
      ownerId,
      memberIds: [ownerId],
      memberRoles: { [ownerId]: 'admin' },
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(board);
    await this.activitiesService.log(
      board.id,
      ownerId,
      'board.created',
      'board',
      board.id,
      { name: dto.name },
    );
    return  board;
  }


  /**
   * Récupère tous les tableaux auxquels un utilisateur est membre
   * @param userId : id de l'utilisateur
   * @returns Liste des tableaux
   */
  async findAllForUser(userId: string): Promise<Board[]> {
    const snapshot = await this.collection.where('memberIds', 'array-contains', userId).get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Board));
  }

  /**
   * Récupère un tableau par son ID
   * @param boardId : id du tableau
   * @returns Tableau trouvé
   * @throws NotFoundException si le tableau n'est pas trouvé
   */
   async findOne(boardId: string): Promise<Board> {
    const doc = await this.collection.doc(boardId).get();
    if (!doc.exists) {
      throw new NotFoundException(`Board ${boardId} not found`);
    }
    return { id: doc.id, ...doc.data() } as Board;
  }

  async update(boardId: string, dto: UpdateBoardDto, userId: string): Promise<Board> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, userId, ['admin']);

    await this.collection.doc(boardId).update({
      ...dto,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(boardId);
    this.realtimeService.emitToBoard(boardId, 'board:updated', updated);
    await this.activitiesService.log(boardId, userId, 'board.updated', 'board', boardId, { ...dto });
    return updated;
  }

  async delete(boardId: string, userId: string): Promise<void> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, userId, ['admin']);

    const batch = firestore.batch();

    // Supprimer les tâches du board
    const tasksSnapshot = await firestore.collection('tasks').where('boardId', '==', boardId).get();
    tasksSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    // Supprimer les colonnes
    const columnsSnapshot = await firestore.collection('columns').where('boardId', '==', boardId).get();
    columnsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    // Supprimer les labels
    const labelsSnapshot = await firestore.collection('labels').where('boardId', '==', boardId).get();
    labelsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    // Supprimer les commentaires liés aux tâches du board
    const commentsSnapshot = await firestore.collection('comments').where('boardId', '==', boardId).get();
    commentsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    // Supprimer les activités
    const activitiesSnapshot = await firestore.collection('activities').where('boardId', '==', boardId).get();
    activitiesSnapshot.docs.forEach(doc => batch.delete(doc.ref));

    // Supprimer le board lui-même
    batch.delete(this.collection.doc(boardId));

    await batch.commit();

    this.realtimeService.emitToBoard(boardId, 'board:deleted', { id: boardId });
    await this.activitiesService.log(boardId, userId, 'board.deleted', 'board', boardId, { name: board.name });
  }


  /**
   * Ajoute un membre à un tableau
   * @param boardId : id du tableau
   * @param userIdToAdd : id de l'utilisateur à ajouter
   * @param role : rôle de l'utilisateur
   * @param requesterId : id de l'utilisateur qui effectue l'ajout
   * @returns Board mis à jour
   * @throws ForbiddenException si l'utilisateur qui effectue l'ajout n'a pas les permissions nécessaires
   */
   async addMember(boardId: string, userIdToAdd: string, role: 'admin' | 'member' | 'viewer', requesterId: string): Promise<Board> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, requesterId, ['admin']);

    if (board.memberIds.includes(userIdToAdd)) {
      return board;
    }

    await this.collection.doc(boardId).update({
      memberIds: FieldValue.arrayUnion(userIdToAdd),
      memberRoles: { ...board.memberRoles, [userIdToAdd]: role },
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(boardId);
    this.realtimeService.emitToBoard(boardId, 'board:members.updated', updated);
    await this.activitiesService.log(boardId, requesterId, 'member.added', 'member', userIdToAdd, { role });

    // email d'invitation au nouveau membre
    try {
      const invited = await this.usersService.findOne(userIdToAdd);
      const inviter = await this.usersService.findOne(requesterId);
      await this.emailService.sendBoardInvite(
        invited.email,
        invited.displayName || invited.email.split('@')[0],
        board.name,
        role,
        inviter.displayName || 'Un membre',
        board.id,
      );
      await this.notificationsService.notifyUser(
        userIdToAdd,
        'Invitation à un board',
        `${inviter.displayName || 'Un membre'} vous a ajouté à « ${board.name} » (${role}).`,
        { boardId: board.id },
      );
    } catch {
      // on ne bloque pas l'ajout si le profil du membre n'existe pas
    }
    return updated;
  }


  /**
   * Supprime un membre d'un tableau
   * @param boardId : id du tableau
   * @param userIdToRemove : id de l'utilisateur à supprimer
   * @param requesterId : id de l'utilisateur qui effectue la suppression
   * @returns Board mis à jour
   * @throws ForbiddenException si l'utilisateur qui effectue la suppression n'a pas les permissions nécessaires
   * @throws ForbiddenException si l'utilisateur à supprimer est le propriétaire du tableau
   */
   async removeMember(boardId: string, userIdToRemove: string, requesterId: string): Promise<Board> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, requesterId, ['admin']);

    if (userIdToRemove === board.ownerId) {
      throw new ForbiddenException('Cannot remove board owner');
    }

    const newMemberRoles = { ...board.memberRoles };
    delete newMemberRoles[userIdToRemove];

    await this.collection.doc(boardId).update({
      memberIds: FieldValue.arrayRemove(userIdToRemove),
      memberRoles: newMemberRoles,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(boardId);
    this.realtimeService.emitToBoard(boardId, 'board:members.updated', updated);
    await this.activitiesService.log(boardId, requesterId, 'member.removed', 'member', userIdToRemove);
    return updated;
  }


  /**
   * Met à jour le rôle d'un membre d'un tableau
   * @param boardId : id du tableau
   * @param userId : id de l'utilisateur
   * @param role : nouveau rôle
   * @param requesterId : id de l'utilisateur qui effectue la modification
   * @returns
   */async updateMemberRole(boardId: string, userId: string, role: 'admin' | 'member' | 'viewer', requesterId: string): Promise<Board> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, requesterId, ['admin']);

    if (userId === board.ownerId) {
      throw new ForbiddenException('Cannot change owner role');
    }

    await this.collection.doc(boardId).update({
      memberRoles: { ...board.memberRoles, [userId]: role },
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(boardId);
    this.realtimeService.emitToBoard(boardId, 'board:members.updated', updated);
    await this.activitiesService.log(boardId, requesterId, 'member.role.updated', 'member', userId, { role });
    return updated;
  }

  /**
   * Transfère la propriété d'un tableau à un autre membre (admin uniquement, destinataire admin).
   * L'ancien propriétaire devient admin.
   */
  async transferOwnership(boardId: string, newOwnerId: string, requesterId: string): Promise<Board> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, requesterId, ['admin']);

    if (requesterId !== board.ownerId) {
      throw new ForbiddenException('Only the owner can transfer ownership');
    }
    if (newOwnerId === requesterId) {
      throw new BadRequestException('New owner must be a different user');
    }
    if (board.memberRoles[newOwnerId] !== 'admin') {
      throw new BadRequestException('New owner must be an admin');
    }

    await this.collection.doc(boardId).update({
      ownerId: newOwnerId,
      memberRoles: {
        ...board.memberRoles,
        [newOwnerId]: 'admin',
        [requesterId]: 'admin',
      },
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(boardId);
    this.realtimeService.emitToBoard(boardId, 'board:members.updated', updated);
    await this.activitiesService.log(boardId, requesterId, 'member.transferred', 'member', newOwnerId);
    return updated;
  }

  /**
   *
   * @param board : tableau sur lequel vérifier les permissions
   * @param userId : id de l'utilisateur
   * @param allowedRoles : rôles autorisés
   * @throws ForbiddenException si l'utilisateur n'a pas les permissions nécessaires
   */
  private checkPermission(board: Board, userId: string, allowedRoles: ('admin' | 'member' | 'viewer')[]): void {
    const userRole = board.memberRoles[userId];
    if (!userRole || !allowedRoles.includes(userRole)) {
      throw new ForbiddenException('Insufficient permissions on this board');
    }
  }

  /**
   * Vérifie si un utilisateur a les permissions nécessaires pour accéder à un tableau
   * @param boardId : id du tableau
   * @param userId : id de l'utilisateur
   * @param allowedRoles : rôles autorisés
   * @returns
   */async assertMember(boardId: string, userId: string, allowedRoles: ('admin' | 'member' | 'viewer')[] = ['admin', 'member', 'viewer']): Promise<Board> {
    const board = await this.findOne(boardId);
    this.checkPermission(board, userId, allowedRoles);
    return board;
  }

  getUserRole(board: Board, userId: string): 'admin' | 'member' | 'viewer' | null {
    return board.memberRoles[userId] ?? null;
  }
}
