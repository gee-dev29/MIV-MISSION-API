import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MessageResponseDto } from '../common/dto/message-response.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { MessagesService } from './messages.service';

@ApiTags('messages')
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({
    summary: 'Send a message to the administrators',
    description:
      'Public endpoint. Accepts a contact form submission and emails it to the admin address. No authentication required.',
  })
  @ApiCreatedResponse({ type: MessageResponseDto })
  create(@Body() dto: CreateMessageDto) {
    return this.messagesService.create(dto);
  }
}
