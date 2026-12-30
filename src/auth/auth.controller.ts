import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { MessageResponseDto } from '../common/dto/message-response.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({
    summary: 'Authenticate a user and return a JWT access token',
  })
  @ApiCreatedResponse({
    type: AuthResponseDto,
    description: 'Authenticated user details and JWT Bearer access token.',
  })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(dto);
  }

  @Get('activation/:token')
  @ApiOperation({
    summary: 'Verify an account activation token and return account details',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        email: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid or expired activation token' })
  getActivationDetails(@Param('token') token: string) {
    if (!token || token.length < 32 || token.length > 128) {
      throw new BadRequestException('Invalid activation token');
    }
    return this.authService.getActivationDetails(token);
  }

  @Post('activate')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Activate an account by setting a password',
  })
  @ApiCreatedResponse({
    type: AuthResponseDto,
    description: 'Account activated; returns user details and a JWT.',
  })
  @ApiBadRequestResponse({ description: 'Invalid or expired activation token' })
  activate(@Body() dto: ResetPasswordDto): Promise<AuthResponseDto> {
    return this.authService.activate(dto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiAcceptedResponse({ type: MessageResponseDto })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOkResponse({ type: MessageResponseDto })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}
