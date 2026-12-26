import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { NotificationsService } from './notifications.service';
import { MissionField } from '../mission-fields/entities/mission-field.entity';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('NotificationsService', () => {
  let service: NotificationsService;
  let sendMail: jest.Mock<Promise<unknown>, [nodemailer.SendMailOptions]>;
  let close: jest.Mock<void, []>;
  const createTransport = jest.mocked(nodemailer.createTransport);

  beforeEach(() => {
    sendMail = jest
      .fn<Promise<unknown>, [nodemailer.SendMailOptions]>()
      .mockResolvedValue(undefined);
    close = jest.fn<void, []>();
    createTransport.mockReturnValue({
      sendMail,
      close,
    } as unknown as nodemailer.Transporter);

    const configService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string | number | boolean> = {
          SMTP_HOST: 'smtp.example.com',
          SMTP_PORT: 587,
          SMTP_SECURE: false,
          SMTP_USER: 'smtp-user',
          SMTP_PASSWORD: 'smtp-password',
          MAIL_FROM: 'missions@example.com',
        };
        return values[key];
      }),
    } as unknown as ConfigService;
    service = new NotificationsService(configService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('delivers assignment notices through SMTP and escapes HTML content', async () => {
    await service.sendMissionaryAssignmentNotice(
      'ada@example.com',
      '<Ada>',
      Object.assign(new MissionField(), {
        name: 'Northern & Eastern',
        country: 'Ghana',
        region: 'Northern Region',
        city: 'Tamale',
        population: 25000,
        denomination: 'The Redemption Faith Church',
        foundedAt: new Date('2020-03-15T00:00:00.000Z'),
        status: 'active',
        verificationStatus: 'verified',
        description: 'Serving the local community.',
        photoUrls: ['https://example.com/field.jpg'],
        contactEmail: 'field@example.org',
      }),
      new Date('2025-03-10T00:00:00.000Z'),
      {
        name: 'Admin <One>',
        email: 'admin@example.org',
        roles: ['Super administrator'],
      },
    );

    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      auth: { user: 'smtp-user', pass: 'smtp-password' },
    });
    const sentEmail = sendMail.mock.calls[0]?.[0];
    expect(sentEmail?.from).toBe('missions@example.com');
    expect(sentEmail?.to).toBe('ada@example.com');
    expect(sentEmail?.subject).toBe(
      'You have been assigned to a mission field',
    );
    expect(sentEmail?.html).toContain('Hello &lt;Ada&gt;');
    expect(sentEmail?.html).toContain('Northern &amp; Eastern');
    expect(sentEmail?.html).toContain('Country:</strong> Ghana');
    expect(sentEmail?.html).toContain(
      'Contact email:</strong> field@example.org',
    );
    expect(sentEmail?.html).toContain('Admin &lt;One&gt;');
    expect(sentEmail?.html).toContain('admin@example.org');
    expect(sentEmail?.text).toContain('Administrator email: admin@example.org');
    expect(close).toHaveBeenCalled();
  });

  it('sends a welcome email with the new account role', async () => {
    await service.sendWelcomeEmail('ada@example.com', 'Ada', ['Missionary']);

    const sentEmail = sendMail.mock.calls[0]?.[0];
    expect(sentEmail?.to).toBe('ada@example.com');
    expect(sentEmail?.subject).toBe('Welcome to MIV Mission');
    expect(sentEmail?.html).toContain('Your account role is: Missionary.');
  });

  it('sends a newsletter separately to each subscriber without exposing recipients', async () => {
    const delivery = await service.sendMissionFieldNewsletter(
      ['one@example.com', 'two@example.com'],
      'Hope Community Mission',
      'Field update',
      'First paragraph.\n\nSecond paragraph.',
      'contact@example.org',
      'https://example.com/cover.jpg',
    );

    expect(delivery).toEqual({ sent: 2, failed: 0 });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(sendMail.mock.calls[0]?.[0].to).toBe('one@example.com');
    expect(sendMail.mock.calls[1]?.[0].to).toBe('two@example.com');
    expect(sendMail.mock.calls[0]?.[0].html).toContain(
      '<img src="https://example.com/cover.jpg"',
    );
    expect(sendMail.mock.calls[0]?.[0].html).toContain(
      '<p>First paragraph.</p><p>Second paragraph.</p>',
    );
    expect(sendMail.mock.calls[0]?.[0].replyTo).toBe('contact@example.org');
    expect(close).toHaveBeenCalled();
  });

  it('rejects email delivery when SMTP is not configured', async () => {
    const serviceWithoutSmtp = new NotificationsService({
      get: jest.fn((key: string) =>
        key === 'MAIL_FROM' ? 'missions@example.com' : undefined,
      ),
    } as unknown as ConfigService);

    await expect(
      serviceWithoutSmtp.sendMissionaryAssignmentNotice(
        'ada@example.com',
        'Ada',
        new MissionField(),
        new Date('2025-03-10T00:00:00.000Z'),
        {
          name: 'Admin Example',
          email: 'admin@example.org',
          roles: ['Super administrator'],
        },
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
