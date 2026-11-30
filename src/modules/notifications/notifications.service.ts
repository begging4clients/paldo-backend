import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private repo: Repository<Notification>,
  ) {}

  /** Pass the money transaction's manager so both save or neither does. */
  async notify(
    m: EntityManager,
    userId: number,
    title: string,
    message: string,
    icon = 'bell',
    link: string | null = null,
  ) {
    await m.insert(Notification, {
      user_id: userId,
      title: title.slice(0, 100),
      message: message.slice(0, 255),
      icon,
      link,
    });
  }

  list(userId: number) {
    return this.repo.find({
      where: { user_id: userId },
      order: { created_at: 'DESC', notification_id: 'DESC' },
      take: 50,
    });
  }

  async markRead(userId: number, ids: number[]) {
    await this.repo.update(
      { user_id: userId, notification_id: In(ids) },
      { is_read: true },
    );
  }

  async markAllRead(userId: number) {
    await this.repo.update(
      { user_id: userId, is_read: false },
      { is_read: true },
    );
  }
}
