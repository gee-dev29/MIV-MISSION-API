import { MessagesService } from './messages.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('MessagesService', () => {
  const sendContactMessage = jest.fn();
  const notificationsService = {
    sendContactMessage,
  } as unknown as NotificationsService;
  const service = new MessagesService(notificationsService);

  beforeEach(() => jest.clearAllMocks());

  it('forwards the contact form to the admin notification email', async () => {
    const dto = {
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      phoneNumber: '+234 801 234 5678',
      subject: 'Hello',
      message: 'I would like to support a mission field.',
    };

    const result = await service.create(dto);

    expect(sendContactMessage).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ message: 'Message sent successfully.' });
  });
});
