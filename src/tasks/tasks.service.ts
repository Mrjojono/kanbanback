import { Injectable, NotFoundException } from '@nestjs/common';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { Task, ChecklistItem, TaskPage } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { BoardsService } from '../boards/boards.service';
import { ColumnsService } from '../columns/columns.service';
// emissions temps reel ajoutees avec l'aide d'une IA (commentaires d'attribution exigés par le sujet)
import { RealtimeService } from '../realtime/realtime.service';
// journalisation et notifications ajoutees avec l'aide d'une IA (commentaires d'attribution exigés par le sujet)
import { ActivitiesService } from '../activities/activities.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class TasksService {
  private readonly collection = firestore.collection('tasks');

  constructor(
    private readonly boardsService: BoardsService,
    private readonly columnsService: ColumnsService,
    private readonly realtimeService: RealtimeService,
    private readonly activitiesService: ActivitiesService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
    private readonly usersService: UsersService,
  ) {}



  /**
   *
   * @param dto : dto de creation d'une tache avec les champs autoriser
   * @param userId : id de l'utilisateur qui cree la tache
   * @returns
   */
  async create(dto: CreateTaskDto, userId: string): Promise<Task> {
    await this.boardsService.assertMember(dto.boardId, userId, ['admin', 'member']);
    await this.columnsService.findOne(dto.columnId, userId);

    const lastTask = await this.collection
      .where('columnId', '==', dto.columnId)
      .orderBy('order', 'desc')
      .limit(1)
      .get();

    const nextOrder = lastTask.empty ? 0 : (lastTask.docs[0].data() as Task).order + 1;
     const now = Timestamp.now();
    const docRef = this.collection.doc();

    const task: Omit<Task, 'id'> & { id: string; createdAt: any; updatedAt: any; dueDate: any } = {
      id: docRef.id,
      title: dto.title,
      description: dto.description ?? '',
      boardId: dto.boardId,
      columnId: dto.columnId,
      order: dto.order ?? nextOrder,
      label: dto.label ?? null,
      assigneeIds: dto.assigneeIds ?? [],
      dueDate: dto.dueDate ? Timestamp.fromDate(dto.dueDate) : null,
      priority: dto.priority ?? 'medium',
      checklist: [],
      attachmentsCount: 0,
      commentsCount: 0,
      viewsCount: 0,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(task);
    this.realtimeService.emitToBoard(task.boardId, 'task:created', task);
    await this.activitiesService.log(task.boardId, userId, 'task.created', 'task', task.id, {
      title: dto.title,
    });
    return task;
  }

  // liste paginee des taches d'un board avec filtres, tri et recherche
  // (filtrage en memoire : plus flexible que les index composes Firestore)
  async findAllByBoard(
    boardId: string,
    userId: string,
    query: QueryTasksDto = {},
  ): Promise<TaskPage> {
    await this.boardsService.assertMember(boardId, userId);

    const snapshot = await this.collection.where('boardId', '==', boardId).get();
    let tasks = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Task));

    // --- filtres ---
    const { columnId, priority, assignee, label, search, dueBefore, dueAfter } = query;

    if (columnId) {
      tasks = tasks.filter((t) => t.columnId === columnId);
    }
    if (priority) {
      tasks = tasks.filter((t) => t.priority === priority);
    }
    if (assignee) {
      tasks = tasks.filter((t) => t.assigneeIds.includes(assignee));
    }
    if (label) {
      const needle = label.toLowerCase();
      tasks = tasks.filter((t) => t.label && t.label.name.toLowerCase().includes(needle));
    }
    if (dueBefore) {
      tasks = tasks.filter((t) => t.dueDate && t.dueDate.toDate() <= dueBefore);
    }
    if (dueAfter) {
      tasks = tasks.filter((t) => t.dueDate && t.dueDate.toDate() >= dueAfter);
    }
    if (search) {
      const needle = search.toLowerCase();
      tasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(needle) ||
          t.description.toLowerCase().includes(needle),
      );
    }

    // --- tri ---
    const dir = query.order === 'desc' ? -1 : 1;
    const priorityRank: Record<string, number> = { low: 0, medium: 1, high: 2 };

    tasks.sort((a, b) => {
      let cmp = 0;

      switch (query.sort) {
        case 'priority':
          cmp = (priorityRank[a.priority] ?? 0) - (priorityRank[b.priority] ?? 0);
          break;
        case 'dueDate': {
          const da = a.dueDate ? a.dueDate.toMillis() : Number.MAX_SAFE_INTEGER;
          const db = b.dueDate ? b.dueDate.toMillis() : Number.MAX_SAFE_INTEGER;
          cmp = da - db;
          break;
        }
        case 'createdAt':
          cmp = a.createdAt.toMillis() - b.createdAt.toMillis();
          break;
        case 'title':
          cmp = a.title.localeCompare(b.title);
          break;
        default:
          // ordre naturel du board : par colonne puis par position
          cmp = a.columnId.localeCompare(b.columnId) || a.order - b.order;
      }

      return cmp * dir;
    });

    // --- pagination ---
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const start = (page - 1) * limit;
    const items = tasks.slice(start, start + limit);

    return {
      items,
      total: tasks.length,
      page,
      limit,
      hasMore: start + limit < tasks.length,
    };
  }

  async findAllByColumn(columnId: string, userId: string): Promise<Task[]> {
    const column = await this.columnsService.findOne(columnId, userId);

    await this.boardsService.assertMember(column.boardId, userId);

    const snapshot = await this.collection
      .where('columnId', '==', columnId)
      .orderBy('order')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Task));
  }

  /**
   * Liste les tâches assignées à un utilisateur sur tous ses boards
   * (regroupe les boardIds des boards dont il est membre, puis filtre assigneeIds).
   */
  async findMyTasks(userId: string): Promise<Task[]> {
    const boards = await this.boardsService.findAllForUser(userId);
    const boardIds = boards.map((b) => b.id);
    if (boardIds.length === 0) return [];

    // Firestore limite 'in' à 10 valeurs → on découpe par tranches de 10
    const results: Task[] = [];
    for (let i = 0; i < boardIds.length; i += 10) {
      const chunk = boardIds.slice(i, i + 10);
      const snapshot = await this.collection
        .where('boardId', 'in', chunk)
        .where('assigneeIds', 'array-contains', userId)
        .get();
      results.push(...snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Task)));
    }

    return results;
  }

  async findOne(taskId: string, userId: string): Promise<Task> {
    const doc = await this.collection.doc(taskId).get();
    if (!doc.exists) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }
    const task = { id: doc.id, ...doc.data() } as Task;
    await this.boardsService.assertMember(task.boardId, userId);
    return task;
  }

  async update(taskId: string, dto: UpdateTaskDto, userId: string): Promise<Task> {
    const task = await this.findOne(taskId, userId);
    await this.boardsService.assertMember(task.boardId, userId, ['admin', 'member']);

    const updateData: Record<string, any> = { ...dto, updatedAt: FieldValue.serverTimestamp() };

    if (dto.dueDate) {
      updateData.dueDate = Timestamp.fromDate(dto.dueDate);
    } else if (dto.dueDate === null) {
      updateData.dueDate = FieldValue.delete();
    }
    if (dto.label === null) {
      updateData.label = FieldValue.delete();
    }

    await this.collection.doc(taskId).update(updateData);
    const updated = await this.findOne(taskId, userId);
    this.realtimeService.emitToBoard(updated.boardId, 'task:updated', updated);
    await this.activitiesService.log(updated.boardId, userId, 'task.updated', 'task', taskId, { ...dto });
    return updated;
  }

  async move(taskId: string, dto: MoveTaskDto, userId: string): Promise<Task> {
    const task = await this.findOne(taskId, userId);
    await this.boardsService.assertMember(task.boardId, userId, ['admin', 'member']);
    await this.columnsService.findOne(dto.columnId, userId);

    const lastTask = await this.collection
      .where('columnId', '==', dto.columnId)
      .orderBy('order', 'desc')
      .limit(1)
      .get();

    const nextOrder = lastTask.empty ? 0 : (lastTask.docs[0].data() as Task).order + 1;
    const order = dto.order ?? nextOrder;

    await this.collection.doc(taskId).update({
      columnId: dto.columnId,
      order,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const moved = await this.findOne(taskId, userId);
    this.realtimeService.emitToBoard(moved.boardId, 'task:moved', moved);
    await this.activitiesService.log(moved.boardId, userId, 'task.moved', 'task', taskId, {
      toColumnId: dto.columnId,
    });
    return moved;
  }

  async reorder(columnId: string, taskOrders: { id: string; order: number }[], userId: string): Promise<void> {
    const column = await this.columnsService.findOne(columnId, userId);
    await this.boardsService.assertMember(column.boardId, userId, ['admin', 'member']);

    const batch = firestore.batch();
    for (const { id, order } of taskOrders) {
      const ref = this.collection.doc(id);
      batch.update(ref, { order });
    }
    await batch.commit();
    this.realtimeService.emitToBoard(column.boardId, 'task:reordered', { columnId, taskOrders });
    await this.activitiesService.log(column.boardId, userId, 'task.reordered', 'task', columnId, {
      count: taskOrders.length,
    });
  }

  async updateChecklist(taskId: string, checklist: ChecklistItem[], userId: string): Promise<Task> {
    const task = await this.findOne(taskId, userId);
    await this.boardsService.assertMember(task.boardId, userId, ['admin', 'member']);

    await this.collection.doc(taskId).update({
      checklist,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(taskId, userId);
    this.realtimeService.emitToBoard(task.boardId, 'task:updated', updated);
    await this.activitiesService.log(task.boardId, userId, 'task.updated', 'task', taskId, { checklist: true });
    return updated;
  }

  async addAssignee(taskId: string, assigneeId: string, userId: string): Promise<Task> {
    const task = await this.findOne(taskId, userId);
    await this.boardsService.assertMember(task.boardId, userId, ['admin', 'member']);

    if (!task.assigneeIds.includes(assigneeId)) {
      await this.collection.doc(taskId).update({
        assigneeIds: FieldValue.arrayUnion(assigneeId),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // on previent la personne assignee via FCM
      await this.notificationsService.notifyUser(
        assigneeId,
        'Nouvelle tâche assignée',
        task.title,
        { taskId, boardId: task.boardId },
      );

      // et par email
      try {
        const assignee = await this.usersService.findOne(assigneeId);
        const board = await this.boardsService.findOne(task.boardId);
        await this.emailService.sendTaskAssigned(
          assignee.email,
          assignee.displayName || assignee.email.split('@')[0],
          task.title,
          board.name,
          board.id,
        );
      } catch {
        // on ne bloque pas l'operation si le profil ou le board n'existe pas
      }
    }

    const updated = await this.findOne(taskId, userId);
    this.realtimeService.emitToBoard(task.boardId, 'task:updated', updated);
    await this.activitiesService.log(task.boardId, userId, 'task.assignee.added', 'task', taskId, {
      assigneeId,
    });
    return updated;
  }

  async removeAssignee(taskId: string, assigneeId: string, userId: string): Promise<Task> {
    const task = await this.findOne(taskId, userId);
    await this.boardsService.assertMember(task.boardId, userId, ['admin', 'member']);

    await this.collection.doc(taskId).update({
      assigneeIds: FieldValue.arrayRemove(assigneeId),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(taskId, userId);
    this.realtimeService.emitToBoard(task.boardId, 'task:updated', updated);
    await this.activitiesService.log(task.boardId, userId, 'task.assignee.removed', 'task', taskId, {
      assigneeId,
    });
    return updated;
  }

  async incrementCommentsCount(taskId: string): Promise<void> {
    await this.collection.doc(taskId).update({
      commentsCount: FieldValue.increment(1),
    });
  }

  async decrementCommentsCount(taskId: string): Promise<void> {
    await this.collection.doc(taskId).update({
      commentsCount: FieldValue.increment(-1),
    });
  }

  async incrementViewsCount(taskId: string): Promise<void> {
    await this.collection.doc(taskId).update({
      viewsCount: FieldValue.increment(1),
    });
  }

  async delete(taskId: string, userId: string): Promise<void> {
    const task = await this.findOne(taskId, userId);
    await this.boardsService.assertMember(task.boardId, userId, ['admin']);

    const commentsSnapshot = await firestore.collection('comments').where('taskId', '==', taskId).get();
    const batch = firestore.batch();
    commentsSnapshot.docs.forEach((doc) => batch.delete(doc.ref));
    batch.delete(this.collection.doc(taskId));
    await batch.commit();

    this.realtimeService.emitToBoard(task.boardId, 'task:deleted', { id: taskId });
    await this.activitiesService.log(task.boardId, userId, 'task.deleted', 'task', taskId, {
      title: task.title,
    });
  }
}
