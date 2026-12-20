import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Resend } from 'resend';
import { EmailDeliveryStatus, EmailLog, EmailLogDocument } from '../../database/schemas';

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  templateName: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend?: Resend;
  private readonly fromAddress: string;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(EmailLog.name) private readonly emailLogModel: Model<EmailLogDocument>,
  ) {
    const apiKey = this.configService.get<string>('integrations.resendApiKey');
    this.fromAddress = this.configService.get<string>(
      'integrations.emailFrom',
      'Malla NDT <noreply@mallandt.example.com>',
    );
    if (apiKey) {
      this.resend = new Resend(apiKey);
    }
  }

  async sendEmail(payload: SendEmailPayload): Promise<EmailLogDocument> {
    const log = await this.emailLogModel.create({
      to: payload.to.toLowerCase(),
      subject: payload.subject,
      templateName: payload.templateName,
      status: EmailDeliveryStatus.QUEUED,
      provider: this.resend ? 'RESEND' : 'DEV_LOG',
      metadata: payload.metadata ?? {},
    });

    try {
      if (this.resend) {
        const result = await this.resend.emails.send({
          from: this.fromAddress,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
        });
        log.status = EmailDeliveryStatus.SENT;
        log.providerMessageId = result.data?.id;
        log.sentAt = new Date();
      } else {
        this.logger.log(`[DEV EMAIL] To=${payload.to} | Subject="${payload.subject}"`);
        log.status = EmailDeliveryStatus.SENT;
        log.providerMessageId = `dev-${Date.now()}`;
        log.sentAt = new Date();
      }
      await log.save();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Email delivery error';
      log.status = EmailDeliveryStatus.FAILED;
      log.errorMessage = message;
      await log.save();
      this.logger.error(`Failed to send email to ${payload.to}: ${message}`);
    }

    return log;
  }
}
