import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Donation } from '../donations/entities/donation.entity';
import { MissionField } from '../mission-fields/entities/mission-field.entity';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface EmailDeliverySummary {
  sent: number;
  failed: number;
}

interface SmtpConfiguration {
  host: string;
  from: string;
  port: number;
  secure: boolean;
  username?: string;
  password?: string;
}

export interface MissionaryAssignmentEmailDetails {
  email: string;
  name: string;
  roles: string[];
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly configService: ConfigService) {}

  assertEmailDeliveryConfigured(): void {
    this.getSmtpConfiguration();
  }

  assertPasswordResetEmailConfigured(): void {
    this.getSmtpConfiguration();
    if (!this.configService.get<string>('PASSWORD_RESET_URL')) {
      throw new ServiceUnavailableException(
        'Password reset email is not configured',
      );
    }
  }

  async sendPasswordResetEmail(
    recipientEmail: string,
    recipientName: string,
    resetUrl: string,
  ): Promise<void> {
    this.assertPasswordResetEmailConfigured();
    const safeName = this.escapeHtml(recipientName);
    const safeUrl = this.escapeHtml(resetUrl);

    await this.send({
      to: recipientEmail,
      subject: 'Reset your MIV Mission password',
      text: `Hello ${recipientName},\n\nUse this link to reset your password. It expires in 30 minutes:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Hello ${safeName},</p><p>Use the link below to reset your password. It expires in 30 minutes.</p><p><a href="${safeUrl}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    });
  }

  assertAccountActivationEmailConfigured(): void {
    this.getSmtpConfiguration();
    if (!this.configService.get<string>('ACCOUNT_ACTIVATION_URL')) {
      throw new ServiceUnavailableException(
        'Account activation email is not configured',
      );
    }
  }

  async sendAccountActivationEmail(
    recipientEmail: string,
    recipientName: string,
    activationUrl: string,
  ): Promise<void> {
    this.assertAccountActivationEmailConfigured();
    const safeName = this.escapeHtml(recipientName);
    const safeUrl = this.escapeHtml(activationUrl);

    await this.send({
      to: recipientEmail,
      subject: 'Activate your MIV Mission account',
      text: `Hello ${recipientName},\n\nYour MIV Mission account has been created. Use the link below to verify your details and set your password. The link expires in 72 hours:\n${activationUrl}\n\nIf you were not expecting this, you can ignore this email.`,
      html: `<p>Hello ${safeName},</p><p>Your MIV Mission account has been created. Use the link below to verify your details and set your password. The link expires in 72 hours.</p><p><a href="${safeUrl}">Activate your account</a></p><p>If you were not expecting this, you can ignore this email.</p>`,
    });
  }

  async sendMissionaryAssignmentNotice(
    recipientEmail: string,
    recipientName: string,
    missionField: MissionField,
    assignedAt: Date,
    administrator: MissionaryAssignmentEmailDetails,
  ): Promise<void> {
    this.assertEmailDeliveryConfigured();
    const safeName = this.escapeHtml(recipientName);
    const safeMissionFieldName = this.escapeHtml(missionField.name);
    const assignedAtText = assignedAt.toISOString().slice(0, 10);
    const safeAdministratorName = this.escapeHtml(administrator.name);
    const safeAdministratorEmail = this.escapeHtml(administrator.email);
    const safeAdministratorRoles = this.escapeHtml(
      administrator.roles.join(', ') || 'Administrator',
    );
    const fieldDetails: Array<[string, string | number | null | undefined]> = [
      ['Country', missionField.country],
      ['Region', missionField.region],
      ['City', missionField.city],
      ['Denomination', missionField.denomination],
      ['Population', missionField.population],
      [
        'Founded',
        missionField.foundedAt
          ? missionField.foundedAt instanceof Date
            ? missionField.foundedAt.toISOString().slice(0, 10)
            : String(missionField.foundedAt).slice(0, 10)
          : undefined,
      ],
      ['Field status', missionField.status],
      ['Verification status', missionField.verificationStatus],
      ['Verification note', missionField.verificationNote],
      ['Contact email', missionField.contactEmail],
      ['Description', missionField.description],
    ];
    const availableFieldDetails = fieldDetails.filter(
      (entry): entry is [string, string | number] =>
        entry[1] !== null && entry[1] !== undefined && entry[1] !== '',
    );
    const textFieldDetails = availableFieldDetails
      .map(([label, value]) => `${label}: ${value}`)
      .join('\n');
    const htmlFieldDetails = availableFieldDetails
      .map(
        ([label, value]) =>
          `<li><strong>${this.escapeHtml(label)}:</strong> ${this.escapeHtml(String(value))}</li>`,
      )
      .join('');
    const photoUrls = missionField.photoUrls?.filter(Boolean) ?? [];
    const textPhotoUrls = photoUrls.length
      ? `\nPhotos:\n${photoUrls.join('\n')}`
      : '';
    const htmlPhotoUrls = photoUrls.length
      ? `<p><strong>Photos:</strong> ${photoUrls.map((url) => this.escapeHtml(url)).join(', ')}</p>`
      : '';

    await this.send({
      to: recipientEmail,
      subject: 'You have been assigned to a mission field',
      text: `Hello ${recipientName},\n\nYou have been assigned to ${missionField.name} as of ${assignedAtText}.\n\nMission field details:\n${textFieldDetails}${textPhotoUrls}\n\nAssigned by: ${administrator.name} (${administrator.roles.join(', ') || 'Administrator'})\nAdministrator email: ${administrator.email}\n\nPlease contact the administrator if you have questions.`,
      html: `<p>Hello ${safeName},</p><p>You have been assigned to <strong>${safeMissionFieldName}</strong> as of ${assignedAtText}.</p><h3>Mission field details</h3><ul>${htmlFieldDetails}</ul>${htmlPhotoUrls}<h3>Administrator</h3><p>${safeAdministratorName} (${safeAdministratorRoles})<br>Email: <a href="mailto:${safeAdministratorEmail}">${safeAdministratorEmail}</a></p><p>Please contact the administrator if you have questions.</p>`,
    });
  }

  async sendWelcomeEmail(
    recipientEmail: string,
    recipientName: string,
    roleNames: string[],
    password?: string,
  ): Promise<void> {
    const safeName = this.escapeHtml(recipientName);
    const roleList = roleNames.length ? roleNames.join(', ') : 'user';
    const safeRoleList = this.escapeHtml(roleList);
    const credentialsText = password
      ? `\n\nYour login credentials:\nEmail: ${recipientEmail}\nPassword: ${password}\n\nPlease change your password after your first sign-in.`
      : '';
    const credentialsHtml = password
      ? `<p>Your login credentials:</p><ul><li><strong>Email:</strong> ${this.escapeHtml(recipientEmail)}</li><li><strong>Password:</strong> ${this.escapeHtml(password)}</li></ul><p>Please change your password after your first sign-in.</p>`
      : '';

    await this.send({
      to: recipientEmail,
      subject: 'Welcome to MIV Mission',
      text: `Hello ${recipientName},\n\nWelcome to MIV Mission. Your account is ready. Your account role${roleNames.length === 1 ? ' is' : 's are'}: ${roleList}.${credentialsText}\n\nSign in using the credentials provided during registration or by your administrator.`,
      html: `<p>Hello ${safeName},</p><p>Welcome to MIV Mission. Your account is ready.</p><p>Your account role${roleNames.length === 1 ? ' is' : 's are'}: ${safeRoleList}.</p>${credentialsHtml}<p>Sign in using the credentials provided during registration or by your administrator.</p>`,
    });
  }

  async sendDonationReceipt(donation: Donation): Promise<void> {
    const safeName = this.escapeHtml(donation.donorName);
    const safeCurrency = this.escapeHtml(donation.currency);
    const safeAmount = this.escapeHtml(String(donation.amount));
    const safeReference = this.escapeHtml(donation.reference);

    await this.send({
      to: donation.donorEmail,
      subject: 'Thank you for your donation',
      text: `Dear ${donation.donorName},\n\nThank you for your donation of ${donation.currency} ${donation.amount} (reference: ${donation.reference}).\n\nGod bless you for your generosity.`,
      html: `<p>Dear ${safeName},</p><p>Thank you for your donation of ${safeCurrency} ${safeAmount} (reference: ${safeReference}).</p><p>God bless you for your generosity.</p>`,
    });
  }

  async sendDonationFailedNotice(donation: Donation): Promise<void> {
    const safeName = this.escapeHtml(donation.donorName);
    const safeReference = this.escapeHtml(donation.reference);

    await this.send({
      to: donation.donorEmail,
      subject: 'Your donation could not be completed',
      text: `Dear ${donation.donorName},\n\nYour donation attempt (reference: ${donation.reference}) was not completed. Please try again.`,
      html: `<p>Dear ${safeName},</p><p>Your donation attempt (reference: ${safeReference}) was not completed. Please try again.</p>`,
    });
  }

  async sendContactMessage(details: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    subject: string;
    message: string;
  }): Promise<void> {
    this.assertEmailDeliveryConfigured();
    const adminEmail =
      this.configService.get<string>('ADMIN_EMAIL') ||
      this.configService.get<string>('MAIL_FROM') ||
      'admin@mivmission.org';
    const safeName = this.escapeHtml(details.fullName);
    const safeEmail = this.escapeHtml(details.email);
    const safePhone = details.phoneNumber
      ? this.escapeHtml(details.phoneNumber)
      : undefined;
    const safeSubject = this.escapeHtml(details.subject);
    const safeMessage = this.escapeHtml(details.message);
    const subject = `[Contact] ${details.subject}`.replace(/[\r\n]+/g, ' ');
    const phoneLine = safePhone ? `\nPhone: ${details.phoneNumber}` : '';
    const phoneHtml = safePhone
      ? `<li><strong>Phone:</strong> ${safePhone}</li>`
      : '';

    await this.send({
      to: adminEmail,
      replyTo: details.email,
      subject,
      text: `New message from the website contact form.\n\nName: ${details.fullName}\nEmail: ${details.email}${phoneLine}\nSubject: ${details.subject}\n\n${details.message}`,
      html: `<h3>New message from the website contact form</h3><ul><li><strong>Name:</strong> ${safeName}</li><li><strong>Email:</strong> ${safeEmail}</li>${phoneHtml}<li><strong>Subject:</strong> ${safeSubject}</li></ul><p>${safeMessage.replace(/\n/g, '<br>')}</p>`,
    });
  }

  async sendAdminAlert(subject: string, html: string): Promise<void> {
    const adminEmail =
      this.configService.get<string>('MAIL_FROM') ?? 'admin@mivmission.org';
    await this.send({ to: adminEmail, subject, html });
  }

  async sendSubscriptionRenewalReminder(
    supporterEmail: string,
    supporterName: string,
    missionFieldName: string,
    amount: string,
    currency: string,
    dueDate: Date,
    daysUntilRenewal: number,
  ): Promise<void> {
    const safeName = this.escapeHtml(supporterName);
    const safeField = this.escapeHtml(missionFieldName);
    const safeAmount = this.escapeHtml(amount);
    const safeCurrency = this.escapeHtml(currency);
    const dueLabel = dueDate.toISOString().slice(0, 10);
    const when =
      daysUntilRenewal === 0
        ? 'today'
        : daysUntilRenewal === 1
          ? 'tomorrow'
          : `in ${daysUntilRenewal} days`;

    await this.send({
      to: supporterEmail,
      subject: `Upcoming subscription renewal for ${missionFieldName}`,
      text: `Hello ${supporterName},\n\nYour ${currency} ${amount} recurring support for ${missionFieldName} will be renewed ${when} (${dueLabel}). The amount will be deducted automatically from your payment method.\n\nGod bless you.`,
      html: `<p>Hello ${safeName},</p><p>Your <strong>${safeCurrency} ${safeAmount}</strong> recurring support for <strong>${safeField}</strong> will be renewed <strong>${when}</strong> (${dueLabel}). The amount will be deducted automatically from your saved payment method.</p><p>God bless you.</p>`,
    });
  }

  async sendSubscriptionChargeNotification(
    recipients: { email: string; name?: string }[],
    missionFieldName: string,
    amount: string,
    currency: string,
    reference: string,
    chargedAt: Date,
  ): Promise<void> {
    if (!recipients.length) return;

    const safeField = this.escapeHtml(missionFieldName);
    const safeAmount = this.escapeHtml(amount);
    const safeCurrency = this.escapeHtml(currency);
    const safeReference = this.escapeHtml(reference);
    const label = chargedAt.toISOString().slice(0, 10);
    const unique = [...new Map(recipients.map((r) => [r.email, r])).values()];

    for (const recipient of unique) {
      const safeName = this.escapeHtml(recipient.name ?? 'there');
      try {
        await this.send({
          to: recipient.email,
          subject: `Subscription charged for ${missionFieldName}`,
          text: `Hello ${recipient.name ?? 'there'},\n\nA recurring support charge of ${currency} ${amount} for ${missionFieldName} succeeded on ${label} (reference: ${reference}).`,
          html: `<p>Hello ${safeName},</p><p>A recurring support charge of <strong>${safeCurrency} ${safeAmount}</strong> for <strong>${safeField}</strong> succeeded on ${label} (reference: ${safeReference}).</p>`,
        });
      } catch (error) {
        this.logger.error(
          `Failed to send subscription charge notification to ${recipient.email}`,
          error instanceof Error ? error.message : String(error),
        );
      }
    }
  }

  async sendSubscriptionPaymentFailedNotice(
    supporterEmail: string,
    supporterName: string,
    missionFieldName: string,
    amount: string,
    currency: string,
    reference: string,
  ): Promise<void> {
    const safeName = this.escapeHtml(supporterName);
    const safeField = this.escapeHtml(missionFieldName);
    const safeAmount = this.escapeHtml(amount);
    const safeCurrency = this.escapeHtml(currency);
    const safeReference = this.escapeHtml(reference);

    await this.send({
      to: supporterEmail,
      subject: `Subscription payment failed for ${missionFieldName}`,
      text: `Hello ${supporterName},\n\nWe could not process your recurring support payment of ${currency} ${amount} for ${missionFieldName} (reference: ${reference}). Please update your payment method to keep your support active.`,
      html: `<p>Hello ${safeName},</p><p>We could not process your recurring support payment of <strong>${safeCurrency} ${safeAmount}</strong> for <strong>${safeField}</strong> (reference: ${safeReference}). Please update your payment method to keep your support active.</p>`,
    });
  }

  async sendVerificationDecisionNotice(
    recipientEmail: string,
    entityLabel: string,
    status: 'verified' | 'rejected',
    note?: string,
  ): Promise<void> {
    const safeEntityLabel = this.escapeHtml(entityLabel);
    const safeNote = note ? this.escapeHtml(note) : undefined;

    await this.send({
      to: recipientEmail,
      subject: `${entityLabel.replace(/[\r\n]+/g, ' ')} ${status}`,
      text: `Your submission "${entityLabel}" has been ${status}.${note ? ` Note: ${note}` : ''}`,
      html: `<p>Your submission "${safeEntityLabel}" has been ${status}.</p>${
        safeNote ? `<p>Note: ${safeNote}</p>` : ''
      }`,
    });
  }

  async sendMissionFieldNewsletter(
    recipientEmails: string[],
    missionFieldName: string,
    title: string,
    content: string,
    replyTo?: string | null,
    coverImageUrl?: string | null,
  ): Promise<EmailDeliverySummary> {
    if (!recipientEmails.length) return { sent: 0, failed: 0 };

    const config = this.getSmtpConfiguration();
    const transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      ...(config.username && config.password
        ? { auth: { user: config.username, pass: config.password } }
        : {}),
    });
    const safeMissionFieldName = this.escapeHtml(missionFieldName);
    const safeTitle = this.escapeHtml(title);
    const safeCoverImageHtml = coverImageUrl
      ? `<p><img src="${this.escapeHtml(coverImageUrl)}" alt="${safeTitle}" style="max-width:100%;height:auto;" /></p>`
      : '';
    const htmlContent = this.escapeHtml(content)
      .split(/\n{2,}/)
      .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
      .join('');
    const text = `${title}\n\n${content}\n\nYou are receiving this newsletter because you subscribed to ${missionFieldName}.`;
    const html = `<h2>${safeTitle}</h2><p><strong>${safeMissionFieldName}</strong></p>${safeCoverImageHtml}${htmlContent}<hr><p>You are receiving this newsletter because you subscribed to ${safeMissionFieldName}.</p>`;
    const subject = `${missionFieldName}: ${title}`.replace(/[\r\n]+/g, ' ');
    const uniqueRecipients = [...new Set(recipientEmails)];
    let sent = 0;
    let failed = 0;

    try {
      for (const recipientEmail of uniqueRecipients) {
        try {
          await transport.sendMail({
            from: config.from,
            to: recipientEmail,
            ...(replyTo ? { replyTo } : {}),
            subject,
            text,
            html,
          });
          sent += 1;
        } catch (error) {
          failed += 1;
          this.logger.error(
            `Failed to deliver newsletter to ${recipientEmail}`,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    } finally {
      transport.close();
    }

    return { sent, failed };
  }

  private async send(message: EmailMessage): Promise<void> {
    const config = this.getSmtpConfiguration();
    const transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      ...(config.username && config.password
        ? { auth: { user: config.username, pass: config.password } }
        : {}),
    });

    try {
      await transport.sendMail({
        from: config.from,
        ...message,
      });
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${message.to}`,
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    } finally {
      transport.close();
    }
  }

  private getSmtpConfiguration(): SmtpConfiguration {
    const host = this.configService.get<string>('SMTP_HOST');
    const fromAddress = this.configService.get<string>('MAIL_FROM');
    const fromName = this.configService.get<string>('MAIL_FROM_NAME');
    const username = this.configService.get<string>('SMTP_USER');
    const password = this.configService.get<string>('SMTP_PASSWORD');

    if (!host || !fromAddress || Boolean(username) !== Boolean(password)) {
      throw new ServiceUnavailableException('Email delivery is not configured');
    }

    const from = fromAddress.includes('<')
      ? fromAddress
      : fromName
        ? `"${fromName}" <${fromAddress}>`
        : fromAddress;

    return {
      host,
      from,
      port: this.configService.get<number>('SMTP_PORT') ?? 587,
      secure: this.configService.get<boolean>('SMTP_SECURE') ?? false,
      ...(username && password ? { username, password } : {}),
    };
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character] ?? character;
    });
  }
}
