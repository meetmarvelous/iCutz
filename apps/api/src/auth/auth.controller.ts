import { Body, Controller, Post, UsePipes } from '@nestjs/common';
import {
  authCredentialsSchema,
  otpVerifySchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
} from '@icutz/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('session')
  @UsePipes(new ZodValidationPipe(authCredentialsSchema))
  async registerOrSignIn(
    @Body()
    body: {
      role: 'CLIENT' | 'BARBER';
      email: string;
      phone: string;
      password: string;
      fullName?: string;
    },
  ) {
    return this.authService.registerOrSignIn(body);
  }

  @Post('otp/verify')
  @UsePipes(new ZodValidationPipe(otpVerifySchema))
  async verifyOtp(@Body() body: { phone: string; code: string }) {
    return this.authService.verifyPhoneOtp(body.phone, body.code);
  }

  @Post('password-reset/request')
  @UsePipes(new ZodValidationPipe(passwordResetRequestSchema))
  async requestPasswordReset(@Body() body: { identifier: string }) {
    return this.authService.requestPasswordReset(body.identifier);
  }

  @Post('password-reset/confirm')
  @UsePipes(new ZodValidationPipe(passwordResetConfirmSchema))
  async confirmPasswordReset(
    @Body() body: { identifier: string; code: string; newPassword: string },
  ) {
    return this.authService.confirmPasswordReset(body.identifier, body.code, body.newPassword);
  }
}
