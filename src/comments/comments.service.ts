import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { Timestamp } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { Comment } from './entities/comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { TasksService } from '../tasks/tasks.service';
import { BoardsService } from '../boards/boards.service';
import { RealtimeService } from '../realtime/realtime.service';
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class CommentsService {
  private readonly collection = firestore.collection('comments');

  constructor(
    private readonly tasksService: TasksService,
    private readonly boardsService: BoardsService,
    private readonly realtimeService: RealtimeService,
    private readonly activitiesService: ActivitiesService,
  ) {}

  // ajoute un commentaire a une tache (l'utilisateur doit etre membre du board)
  async create(taskId: string, dto: CreateCommentDto, userId: string): Promise<Comment> {
    const task = await this.tasksService.findOne(taskId, userId);

    const userDoc = await firestore.collection('users').doc(userId).get();
    const user = userDoc.data() ?? {};

    const docRef = this.collection.doc();
    const comment: Comment & { createdAt: Timestamp } = {
      id: docRef.id,
      taskId,
      boardId: task.boardId,
      authorId: userId,
      authorName: user.displayName ?? '',
      authorPhoto: user.photoURL ?? null,
      text: dto.text,
      createdAt: Timestamp.now(),
    };

    await docRef.set(comment);
    await this.tasksService.incrementCommentsCount(taskId);

    // on previent les clients connectes au board
    this.realtimeService.emitToBoard(task.boardId, 'comment:created', comment);
    await this.activitiesService.log(task.boardId, userId, 'comment.created', 'comment', comment.id, { taskId, text: dto.text.substring(0, 100) });
    return comment;
  }

  // liste les commentaires d'une tache, du plus ancien au plus recent
  async findAllByTask(taskId: string, userId: string): Promise<Comment[]> {
    await this.tasksService.findOne(taskId, userId);

    const snapshot = await this.collection.where('taskId', '==', taskId).get();

    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as Comment))
      .sort((a, b) => {
        const diff = a.createdAt.seconds - b.createdAt.seconds;
        return diff !== 0 ? diff : a.createdAt.nanoseconds - b.createdAt.nanoseconds;
      });
  }

  // suppression : reservee a l'auteur du commentaire ou a un admin du board
  async delete(commentId: string, userId: string): Promise<void> {
    const doc = await this.collection.doc(commentId).get();
    if (!doc.exists) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }
    const comment = { id: doc.id, ...doc.data() } as Comment;

    await this.tasksService.findOne(comment.taskId, userId);

    const board = await this.boardsService.findOne(comment.boardId);
    const role = this.boardsService.getUserRole(board, userId);

    if (comment.authorId !== userId && role !== 'admin') {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await doc.ref.delete();
    await this.tasksService.decrementCommentsCount(comment.taskId);

    this.realtimeService.emitToBoard(comment.boardId, 'comment:deleted', { id: commentId });
    await this.activitiesService.log(comment.boardId, userId, 'comment.deleted', 'comment', commentId, { taskId: comment.taskId });
  }

  // edition : reservee a l'auteur du commentaire
  async update(commentId: string, text: string, userId: string): Promise<Comment> {
    const doc = await this.collection.doc(commentId).get();
    if (!doc.exists) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }
    const comment = { id: doc.id, ...doc.data() } as Comment;

    await this.tasksService.findOne(comment.taskId, userId);

    if (comment.authorId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    await doc.ref.update({ text });
    const updated = await doc.ref.get();
    const updatedComment = { id: doc.id, ...updated.data() } as Comment;
    this.realtimeService.emitToBoard(comment.boardId, 'comment:updated', updatedComment);
    await this.activitiesService.log(comment.boardId, userId, 'comment.updated', 'comment', commentId, { taskId: comment.taskId });
    return updatedComment;
  }
}
