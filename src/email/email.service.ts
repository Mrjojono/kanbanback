// Service d'envoi d'emails transactionnels via Resend  construit a partir d'une agent Ia

import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Resend } from 'resend';

/**
 * Envoi d'emails transactionnels via Resend.
 * Silencieux si RESEND_API_KEY n'est pas configurée : l'échec d'un email
 * ne doit jamais faire échouer l'opération principale. whoohoo my little  feature ^_^
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;
  private readonly from: string;
  private readonly cache = new Map<string, string>();

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    this.from = process.env.RESEND_FROM ?? 'Atlas Kanban <no-reply@joankekeli.tech>';
    this.resend = apiKey ? new Resend(apiKey) : null;

    if (!apiKey) {
      this.logger.warn(
        'RESEND_API_KEY absent : les emails ne seront pas envoyés (mode silencieux)',
      );
    }
  }

  /** Envoie un email simple. Retourne true si envoyé, false sinon (jamais d'exception). */
  async send(to: string, subject: string, html: string): Promise<boolean> {
    if (!this.resend) {
      return false;
    }

    try {
      await this.resend.emails.send({ from: this.from, to, subject, html });
      return true;
    } catch (err) {
      this.logger.error(`Email "${subject}" vers ${to} échoué:`, err);
      return false;
    }
  }

  /**
   * Lit un template HTML depuis src/email/templates et remplace les
   * placeholders {{cle}} par les valeurs fournies.
   * Ne jette jamais : si le fichier est introuvable, on retombe sur un
   * gabarit minimal pour ne pas faire échouer l'opération principale.
   */
  private render(file: string, vars: Record<string, string | number>): string {
    let html = this.cache.get(file);
    if (html === undefined) {
      try {
        html = readFileSync(join(__dirname, 'templates', file), 'utf8');
      } catch {
        this.logger.warn(`Template email "${file}" introuvable, gabarit minimal utilisé`);
        html = `<div style="font-family:Inter,Arial,sans-serif;color:#1a1d21;">{{body}}</div>`;
      }
      this.cache.set(file, html);
    }
    return html.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, key: string) =>
      String(vars[key] ?? m),
    );
  }



  // --- emails transactionnels du projet ---

  /** Email de bienvenue après l'inscription. */
  async sendWelcome(to: string, name: string): Promise<boolean> {
    const html = this.render('welcome.html', { name, frontUrl: this.frontUrl() });
    return this.send(to, 'Bienvenue sur Atlas Kanban', html);
  }

  /** Email à la personne assignée à une tâche. */
  async sendTaskAssigned(
    to: string,
    name: string,
    taskTitle: string,
    boardName: string,
    boardId: string,
  ): Promise<boolean> {
    const html = this.render('task-assigned.html', {
      name,
      taskTitle,
      boardName,
      taskUrl: `${this.frontUrl()}/boards/${boardId}`,
    });
    return this.send(to, `Nouvelle tâche assignée : ${taskTitle}`, html);
  }

  /** Email d'invitation à un nouveau membre d'un tableau. */
  async sendBoardInvite(
    to: string,
    name: string,
    boardName: string,
    role: string,
    inviterName: string,
    boardId: string,
  ): Promise<boolean> {
    const html = this.render('board-invite.html', {
      name,
      boardName,
      role,
      inviterName,
      boardUrl: `${this.frontUrl()}/boards/${boardId}`,
    });
    return this.send(to, `Invitation au tableau ${boardName}`, html);
  }

  /** Email lors d'un changement de rôle d'un utilisateur. */
  async sendRoleChanged(to: string, name: string, role: string): Promise<boolean> {
    const html = this.render('role-changed.html', { name, role });
    return this.send(to, 'Votre rôle a été mis à jour', html);
  }

  private frontUrl(): string {
    return process.env.FRONTEND_URL ?? 'http://localhost:4200';
  }
}
