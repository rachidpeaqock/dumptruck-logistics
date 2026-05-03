import { Controller, Post, Get, Body, UseGuards, Request, Res, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { UserRole } from '@prisma/client';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private config: ConfigService,
  ) {}

  // ── Email + password ────────────────────────────────────────────────────
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Request() req) {
    return this.authService.me(req.user.sub);
  }

  // ── Google OAuth ────────────────────────────────────────────────────────
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin() {
    /* Redirect handled by Passport */
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Request() req, @Query('state') state: string, @Res() res: Response) {
    const role = (state === 'DRIVER' ? UserRole.DRIVER : UserRole.CUSTOMER);
    const { accessToken, role: userRole } = await this.authService.validateOAuthLogin(req.user, role);
    return res.redirect(this.buildRedirect(accessToken, userRole));
  }

  // ── Facebook OAuth ──────────────────────────────────────────────────────
  @Get('facebook')
  @UseGuards(AuthGuard('facebook'))
  facebookLogin() {
    /* Redirect handled by Passport */
  }

  @Get('facebook/callback')
  @UseGuards(AuthGuard('facebook'))
  async facebookCallback(@Request() req, @Query('state') state: string, @Res() res: Response) {
    const role = (state === 'DRIVER' ? UserRole.DRIVER : UserRole.CUSTOMER);
    const { accessToken, role: userRole } = await this.authService.validateOAuthLogin(req.user, role);
    return res.redirect(this.buildRedirect(accessToken, userRole));
  }

  /** Sends the user back to the SPA with the JWT in the query string. */
  private buildRedirect(token: string, role: string): string {
    const base = this.config.get<string>('OAUTH_REDIRECT_BASE', 'http://localhost:4200');
    return `${base}/oauth-callback?token=${encodeURIComponent(token)}&role=${role}`;
  }
}
