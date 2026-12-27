import { Injectable } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class MessagesService {
  constructor(private readonly notificationsService: NotificationsService) {}

  async create(dto: CreateMessageDto): Promise<{ message: string }> {
    await this.notificationsService.sendContactMessage({
      fullName: dto.fullName,
      email: dto.email,
      phoneNumber: dto.phoneNumber,
      subject: dto.subject,
      message: dto.message,
    });
    return { message: 'Message sent successfully.' };
  }
}
