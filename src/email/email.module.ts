import { Module } from '@nestjs/common';
import { EmailService } from './email.service';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from './queue.service';
import { ProcessorService } from './processor.service';
import { ResendModule } from 'nestjs-resend';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email',
    }),
    ResendModule.forRootAsync({
      useFactory: () => ({
        apiKey: process.env.RESEND_API_KEY!,
      }),
    }),
  ],
  providers: [EmailService, QueueService, ProcessorService],
  exports: [QueueService],
})
export class EmailModule {}
