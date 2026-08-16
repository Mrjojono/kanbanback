/**
 * Seed script — vide Firebase puis crée des données de démo réalistes.
 *
 * Usage :
 *   cd kanbanback
 *   npx ts-node seed/seed.ts
 *
 * Prérequis : le fichier credentials/firebase-service-account.json
 * ou la variable FIREBASE_SA_BASE64 doit être disponible.
 */

import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { initializeApp, cert, getApps, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';

// ── Firebase init ──────────────────────────────────────────────

function initFirebase(): App {
  if (getApps().length > 0) return getApps()[0];

  let serviceAccount: Record<string, string>;

  if (process.env.FIREBASE_SA_BASE64) {
    serviceAccount = JSON.parse(
      Buffer.from(process.env.FIREBASE_SA_BASE64, 'base64').toString(),
    );
  } else {
    const candidates = [
      join(process.cwd(), 'credentials', 'firebase-service-account.json'),
      join(process.cwd(), 'firebase-service-account.json'),
    ];
    const found = candidates.find((p) => existsSync(p));
    if (!found) {
      throw new Error('Firebase service account not found');
    }
    serviceAccount = JSON.parse(readFileSync(found, 'utf8'));
  }

  return initializeApp({ credential: cert(serviceAccount as any) });
}

const app = initFirebase();
const auth = getAuth();
const db = getFirestore();

// ── Helpers ────────────────────────────────────────────────────

const now = Timestamp.now();
const daysAgo = (n: number) => Timestamp.fromDate(new Date(Date.now() - n * 86_400_000));
const hoursAgo = (n: number) => Timestamp.fromDate(new Date(Date.now() - n * 3_600_000));

function ref(collection: string) {
  return db.collection(collection).doc();
}

// ── Demo users ─────────────────────────────────────────────────

interface DemoUser {
  email: string;
  password: string;
  displayName: string;
  photoURL: string | null;
  role: 'admin' | 'member' | 'viewer';
}

const DEMO_USERS: DemoUser[] = [
  {
    email: 'demo@kanban.com',
    password: 'Demo@2026!',
    displayName: 'Joan Kekeli',
    photoURL: null,
    role: 'admin',
  },
  {
    email: 'alice@kanban.com',
    password: 'Demo@2026!',
    displayName: 'Alice Martin',
    photoURL: null,
    role: 'member',
  },
  {
    email: 'bob@kanban.com',
    password: 'Demo@2026!',
    displayName: 'Bob Dupont',
    photoURL: null,
    role: 'member',
  },
  {
    email: 'clara@kanban.com',
    password: 'Demo@2026!',
    displayName: 'Clara Benali',
    photoURL: null,
    role: 'viewer',
  },
];

// ── Step 1 : Tout supprimer ────────────────────────────────────

async function deleteAll(): Promise<void> {
  console.log(' Suppression de toutes les données…');

  // Firestore collections
  const collections = [
    'users',
    'boards',
    'columns',
    'tasks',
    'labels',
    'comments',
    'activities',
    'notifications',
  ];

  for (const col of collections) {
    const snapshot = await db.collection(col).get();
    const batch = db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    console.log(`   ✓ ${col} (${snapshot.size} docs supprimés)`);
  }

  // Firebase Auth users
  let nextPageToken: string | undefined;
  let totalDeleted = 0;
  do {
    const listResult = await auth.listUsers(1000, nextPageToken);
    const uids = listResult.users.map((u) => u.uid);
    if (uids.length > 0) {
      await auth.deleteUsers(uids);
      totalDeleted += uids.length;
    }
    nextPageToken = listResult.pageToken;
  } while (nextPageToken);

  console.log(`   ✓ Firebase Auth (${totalDeleted} utilisateurs supprimés)\n`);
}

// ── Step 2 : Créer les users ──────────────────────────────────

interface CreatedUser extends DemoUser {
  uid: string;
}

async function createUsers(): Promise<CreatedUser[]> {
  console.log(' Création des utilisateurs…');
  const created: CreatedUser[] = [];

  for (const u of DEMO_USERS) {
    const record = await auth.createUser({
      email: u.email,
      password: u.password,
      displayName: u.displayName,
      photoURL: u.photoURL ?? undefined,
      emailVerified: true,
    });

    await db.collection('users').doc(record.uid).set({
      uid: record.uid,
      email: u.email,
      displayName: u.displayName,
      photoURL: u.photoURL,
      role: u.role,
      fcmTokens: [],
      createdAt: now,
    });

    created.push({ ...u, uid: record.uid });
    console.log(`   ✓ ${u.displayName} (${u.email}) → ${record.uid}`);
  }

  console.log();
  return created;
}

// ── Step 3 : Boards ────────────────────────────────────────────

async function createBoards(users: CreatedUser[]) {
  console.log(' Création des boards…');

  const [owner, alice, bob, clara] = users;

  // Board 1 — Engineering Project
  const board1Ref = ref('boards');
  const board1 = {
    id: board1Ref.id,
    name: 'Engineering Project',
    description: 'Gestion du développement de la plateforme Kanban.',
    ownerId: owner.uid,
    memberIds: [owner.uid, alice.uid, bob.uid],
    memberRoles: {
      [owner.uid]: 'admin',
      [alice.uid]: 'member',
      [bob.uid]: 'member',
    },
    createdAt: daysAgo(30),
    updatedAt: daysAgo(1),
  };
  await board1Ref.set(board1);
  console.log(`   ✓ "${board1.name}" (${board1Ref.id})`);

  // Board 2 — Design System
  const board2Ref = ref('boards');
  const board2 = {
    id: board2Ref.id,
    name: 'Design System',
    description: 'Composants UI réutilisables et guidelines.',
    ownerId: alice.uid,
    memberIds: [alice.uid, owner.uid, clara.uid],
    memberRoles: {
      [alice.uid]: 'admin',
      [owner.uid]: 'member',
      [clara.uid]: 'viewer',
    },
    createdAt: daysAgo(15),
    updatedAt: daysAgo(2),
  };
  await board2Ref.set(board2);
  console.log(`   ✓ "${board2.name}" (${board2Ref.id})`);

  return { board1, board2 };
}

// ── Step 4 : Colonnes ──────────────────────────────────────────

async function createColumns(board1Id: string, board2Id: string) {
  console.log(' Création des colonnes…');

  const cols1Data = [
    { name: 'À faire', color: '#6366f1', order: 0 },
    { name: 'En cours', color: '#f59e0b', order: 1 },
    { name: 'En revue', color: '#8b5cf6', order: 2 },
    { name: 'Terminé', color: '#22c55e', order: 3 },
  ];

  const cols2Data = [
    { name: 'Backlog', color: '#6366f1', order: 0 },
    { name: 'Design', color: '#ec4899', order: 1 },
    { name: 'Dev', color: '#f59e0b', order: 2 },
    { name: 'Done', color: '#22c55e', order: 3 },
  ];

  const cols1: Record<string, string> = {};
  for (const c of cols1Data) {
    const r = ref('columns');
    await r.set({ id: r.id, boardId: board1Id, ...c });
    cols1[c.name] = r.id;
    console.log(`   ✓ ${c.name} (board 1)`);
  }

  const cols2: Record<string, string> = {};
  for (const c of cols2Data) {
    const r = ref('columns');
    await r.set({ id: r.id, boardId: board2Id, ...c });
    cols2[c.name] = r.id;
    console.log(`   ✓ ${c.name} (board 2)`);
  }

  return { cols1, cols2 };
}

// ── Step 5 : Labels ────────────────────────────────────────────

async function createLabels(board1Id: string, board2Id: string) {
  console.log(' Création des labels…');

  const labelsData = [
    { boardId: board1Id, name: 'Backend', color: '#2ED06E' },
    { boardId: board1Id, name: 'Frontend', color: '#5B8DEF' },
    { boardId: board1Id, name: 'Bug', color: '#EF4444' },
    { boardId: board1Id, name: 'Feature', color: '#8B5CF6' },
    { boardId: board1Id, name: 'Urgent', color: '#F97316' },
    { boardId: board2Id, name: 'Composant', color: '#06B6D4' },
    { boardId: board2Id, name: 'Documentation', color: '#A855F7' },
    { boardId: board2Id, name: 'Refactor', color: '#EAB308' },
  ];

  const labels: { id: string; boardId: string; name: string; color: string }[] = [];
  for (const l of labelsData) {
    const r = ref('labels');
    const label = { id: r.id, ...l, createdAt: now };
    await r.set(label);
    labels.push(label);
    console.log(`   ✓ ${l.name} (${l.color})`);
  }

  return labels;
}

// ── Step 6 : Tâches ────────────────────────────────────────────

async function createTasks(
  board1Id: string,
  board2Id: string,
  cols1: Record<string, string>,
  cols2: Record<string, string>,
  users: CreatedUser[],
  labels: { id: string; boardId: string; name: string; color: string }[],
) {
  console.log(' Création des tâches…');

  const [owner, alice, bob] = users;
  const getLabel = (boardId: string, name: string) =>
    labels.find((l) => l.boardId === boardId && l.name === name);

  const tasksData = [
    // ── Board 1 : Engineering Project ──
    // À faire
    {
      title: 'Configurer CI/CD pipeline',
      description: 'Mettre en place GitHub Actions pour le build automatique et les tests.',
      boardId: board1Id, columnId: cols1['À faire'], order: 0, priority: 'high' as const,
      assigneeIds: [bob.uid], dueDate: daysAgo(-5),
      label: getLabel(board1Id, 'Backend'),
      checklist: [
        { text: 'Créer le workflow YAML', done: true },
        { text: 'Configurer les tests', done: false },
        { text: 'Ajouter le déploiement', done: false },
      ],
    },
    {
      title: 'Ajouter la pagination côté API',
      description: 'Implémenter la pagination curseur pour les listes longues.',
      boardId: board1Id, columnId: cols1['À faire'], order: 1, priority: 'medium' as const,
      assigneeIds: [owner.uid], dueDate: daysAgo(-3),
      label: getLabel(board1Id, 'Feature'),
      checklist: [],
    },
    {
      title: 'Corriger le bug de drag & drop sur mobile',
      description: 'Le drag ne fonctionne pas sur les écrans tactiles.',
      boardId: board1Id, columnId: cols1['À faire'], order: 2, priority: 'high' as const,
      assigneeIds: [alice.uid], dueDate: daysAgo(-1),
      label: getLabel(board1Id, 'Bug'),
      checklist: [],
    },
    // En cours
    {
      title: 'Brancher l\'authentification Firebase',
      description: 'Connecter le login/register à Firebase Identity Toolkit.',
      boardId: board1Id, columnId: cols1['En cours'], order: 0, priority: 'high' as const,
      assigneeIds: [owner.uid, alice.uid], dueDate: daysAgo(-2),
      label: getLabel(board1Id, 'Backend'),
      checklist: [
        { text: 'Login endpoint', done: true },
        { text: 'Register endpoint', done: true },
        { text: 'Token refresh', done: false },
        { text: 'Guards Angular', done: false },
      ],
    },
    {
      title: 'Concevoir le dashboard responsive',
      description: 'Layout mobile-first avec grilles CSS.',
      boardId: board1Id, columnId: cols1['En cours'], order: 1, priority: 'medium' as const,
      assigneeIds: [alice.uid], dueDate: daysAgo(-4),
      label: getLabel(board1Id, 'Frontend'),
      checklist: [
        { text: 'Maquette Figma', done: true },
        { text: 'Breakpoints tablette', done: true },
        { text: 'Breakpoints mobile', done: false },
      ],
    },
    // En revue
    {
      title: 'API CRUD des boards',
      description: 'Endpoints REST pour créer, lire, modifier et supprimer des boards.',
      boardId: board1Id, columnId: cols1['En revue'], order: 0, priority: 'medium' as const,
      assigneeIds: [owner.uid], dueDate: daysAgo(-6),
      label: getLabel(board1Id, 'Backend'),
      checklist: [
        { text: 'GET /boards', done: true },
        { text: 'POST /boards', done: true },
        { text: 'PATCH /boards/:id', done: true },
        { text: 'DELETE /boards/:id', done: true },
      ],
    },
    // Terminé
    {
      title: 'Setup du projet NestJS',
      description: 'Initialisation de l\'architecture backend avec modules et providers.',
      boardId: board1Id, columnId: cols1['Terminé'], order: 0, priority: 'low' as const,
      assigneeIds: [owner.uid], dueDate: daysAgo(20),
      label: getLabel(board1Id, 'Backend'),
      checklist: [],
    },
    {
      title: 'Architecture du projet Angular',
      description: 'Structure en modules, routing lazy-load, standalone components.',
      boardId: board1Id, columnId: cols1['Terminé'], order: 1, priority: 'low' as const,
      assigneeIds: [alice.uid], dueDate: daysAgo(18),
      label: getLabel(board1Id, 'Frontend'),
      checklist: [],
    },

    // ── Board 2 : Design System ──
    // Backlog
    {
      title: 'Créer le composant Modal',
      description: 'Modal réutilisable avec trap focus et animation.',
      boardId: board2Id, columnId: cols2['Backlog'], order: 0, priority: 'medium' as const,
      assigneeIds: [], dueDate: daysAgo(-10),
      label: getLabel(board2Id, 'Composant'),
      checklist: [],
    },
    {
      title: 'Documentation Storybook',
      description: 'Documenter chaque composant avec des stories interactives.',
      boardId: board2Id, columnId: cols2['Backlog'], order: 1, priority: 'low' as const,
      assigneeIds: [alice.uid], dueDate: null,
      label: getLabel(board2Id, 'Documentation'),
      checklist: [],
    },
    // Design
    {
      title: 'Palette de couleurs Dark Mode',
      description: 'Définir les tokens CSS pour le thème sombre.',
      boardId: board2Id, columnId: cols2['Design'], order: 0, priority: 'high' as const,
      assigneeIds: [alice.uid], dueDate: daysAgo(-3),
      label: getLabel(board2Id, 'Composant'),
      checklist: [
        { text: 'Tokens de base', done: true },
        { text: 'Contraste AA', done: true },
        { text: 'Test accessibilité', done: false },
      ],
    },
    // Dev
    {
      title: 'Composant Button',
      description: 'Boutons primaires, secondaires, ghosts, sizes s/m/l.',
      boardId: board2Id, columnId: cols2['Dev'], order: 0, priority: 'medium' as const,
      assigneeIds: [bob.uid], dueDate: daysAgo(-1),
      label: getLabel(board2Id, 'Composant'),
      checklist: [
        { text: 'Variants', done: true },
        { text: 'Sizes', done: true },
        { text: 'Disabled state', done: false },
      ],
    },
    // Done
    {
      title: 'Setup du repo Design System',
      description: 'Initialiser le projet avec Nx, SCSS et linting.',
      boardId: board2Id, columnId: cols2['Done'], order: 0, priority: 'low' as const,
      assigneeIds: [alice.uid], dueDate: daysAgo(12),
      label: getLabel(board2Id, 'Refactor'),
      checklist: [],
    },
  ];

  const createdTasks: { id: string; boardId: string; title: string }[] = [];

  for (const t of tasksData) {
    const r = ref('tasks');
    const task = {
      id: r.id,
      title: t.title,
      description: t.description,
      boardId: t.boardId,
      columnId: t.columnId,
      order: t.order,
      label: t.label ? { name: t.label.name, color: t.label.color } : null,
      assigneeIds: t.assigneeIds,
      dueDate: t.dueDate,
      priority: t.priority,
      checklist: t.checklist,
      attachmentsCount: 0,
      commentsCount: 0,
      viewsCount: Math.floor(Math.random() * 20),
      createdBy: owner.uid,
      createdAt: daysAgo(Math.floor(Math.random() * 25) + 1),
      updatedAt: daysAgo(Math.floor(Math.random() * 5)),
    };
    await r.set(task);
    createdTasks.push({ id: r.id, boardId: t.boardId, title: t.title });
    console.log(`   ✓ ${t.title}`);
  }

  return createdTasks;
}

// ── Step 7 : Commentaires ──────────────────────────────────────

async function createComments(
  tasks: { id: string; boardId: string; title: string }[],
  users: CreatedUser[],
) {
  console.log(' Création des commentaires…');

  const [owner, alice, bob] = users;
  const taskWithComments = tasks.find((t) => t.title.includes('authentification'));
  if (!taskWithComments) return;

  const commentsData = [
    {
      taskId: taskWithComments.id,
      boardId: taskWithComments.boardId,
      authorId: owner.uid,
      authorName: owner.displayName,
      authorPhoto: null,
      text: 'Le login fonctionne, il faut encore gérer le refresh du token automatiquement.',
    },
    {
      taskId: taskWithComments.id,
      boardId: taskWithComments.boardId,
      authorId: alice.uid,
      authorName: alice.displayName,
      authorPhoto: null,
      text: 'Je m\'occupe du guard Angular pour protéger les routes.',
    },
    {
      taskId: taskWithComments.id,
      boardId: taskWithComments.boardId,
      authorId: bob.uid,
      authorName: bob.displayName,
      authorPhoto: null,
      text: 'Pense à ajouter le redirect vers /login si le token est expiré.',
    },
  ];

  for (const c of commentsData) {
    const r = ref('comments');
    await r.set({
      id: r.id,
      ...c,
      createdAt: hoursAgo(Math.floor(Math.random() * 48)),
    });
    console.log(`   ✓ Commentaire de ${c.authorName}`);
  }
}

// ── Step 8 : Activités ─────────────────────────────────────────

async function createActivities(
  boards: { id: string; name: string }[],
  tasks: { id: string; boardId: string; title: string }[],
  users: CreatedUser[],
) {
  console.log(' Création des activités…');

  const [owner, alice, bob] = users;
  const board1 = boards[0];

  const activitiesData = [
    { boardId: board1.id, actorId: owner.uid, actorName: owner.displayName, action: 'board.created', entityType: 'board', entityId: board1.id, details: { name: board1.name } },
    { boardId: board1.id, actorId: owner.uid, actorName: owner.displayName, action: 'column.created', entityType: 'column', entityId: 'x', details: { name: 'À faire' } },
    { boardId: board1.id, actorId: owner.uid, actorName: owner.displayName, action: 'column.created', entityType: 'column', entityId: 'x', details: { name: 'En cours' } },
    { boardId: board1.id, actorId: alice.uid, actorName: alice.displayName, action: 'task.created', entityType: 'task', entityId: tasks[0]?.id ?? 'x', details: { title: tasks[0]?.title ?? '' } },
    { boardId: board1.id, actorId: bob.uid, actorName: bob.displayName, action: 'member.added', entityType: 'member', entityId: bob.uid, details: { role: 'member' } },
    { boardId: board1.id, actorId: owner.uid, actorName: owner.displayName, action: 'task.moved', entityType: 'task', entityId: tasks[1]?.id ?? 'x', details: { toColumnId: 'En cours' } },
    { boardId: board1.id, actorId: alice.uid, actorName: alice.displayName, action: 'comment.created', entityType: 'task', entityId: tasks[1]?.id ?? 'x', details: {} },
  ];

  for (const a of activitiesData) {
    const r = ref('activities');
    await r.set({
      id: r.id,
      ...a,
      createdAt: hoursAgo(Math.floor(Math.random() * 72)),
    });
  }
  console.log(`   ✓ ${activitiesData.length} activités créées`);
}

// ── Step 9 : Notifications ─────────────────────────────────────

async function createNotifications(users: CreatedUser[]) {
  console.log(' Création des notifications…');

  const [owner, alice, bob] = users;

  const notifsData = [
    { uid: alice.uid, title: 'Nouvelle tâche assignée', body: 'Bob t\'a assigné sur « Configurer CI/CD pipeline ».', read: false },
    { uid: owner.uid, title: 'Commentaire ajouté', body: 'Alice a commenté sur « Brancher l\'authentification Firebase ».', read: true },
    { uid: bob.uid, title: 'Invitation à un board', body: 'Joan t\'a ajouté au board « Engineering Project ».', read: true },
    { uid: alice.uid, title: 'Tâche terminée', body: '« Architecture du projet Angular » est marquée terminée.', read: false },
  ];

  for (const n of notifsData) {
    const r = ref('notifications');
    await r.set({
      id: r.id,
      ...n,
      data: {},
      createdAt: hoursAgo(Math.floor(Math.random() * 24)),
    });
  }
  console.log(`   ✓ ${notifsData.length} notifications créées`);
}

// ── Main ───────────────────────────────────────────────────────

async function main() {
  console.log('\n═══════════════════════════════════════════');
  console.log('  KANBAN DEMO SEED');
  console.log('═══════════════════════════════════════════\n');

  await deleteAll();
  const users = await createUsers();
  const { board1, board2 } = await createBoards(users);
  const { cols1, cols2 } = await createColumns(board1.id, board2.id);
  const labels = await createLabels(board1.id, board2.id);
  const tasks = await createTasks(board1.id, board2.id, cols1, cols2, users, labels);
  await createComments(tasks, users);
  await createActivities(
    [
      { id: board1.id, name: board1.name },
      { id: board2.id, name: board2.name },
    ],
    tasks,
    users,
  );
  await createNotifications(users);

  console.log('\n═══════════════════════════════════════════');
  console.log('  SEED TERMINÉ !');
  console.log('═══════════════════════════════════════════');
  console.log('\nComptes de démo :\n');
  for (const u of DEMO_USERS) {
    console.log(`  ${u.displayName.padEnd(20)} ${u.email.padEnd(25)} ${u.password}`);
  }
  console.log('\n');
  process.exit(0);
}

main().catch((err) => {
  console.error('Erreur fatale :', err);
  process.exit(1);
});
