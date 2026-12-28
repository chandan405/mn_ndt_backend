import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  ResetPasswordDto,
  TraineeSignupDto,
  UpdateTraineeProfileDto,
} from './dto/auth.dto';

const REFRESH_COOKIE_NAME = 'malla_refresh_token';

@ApiTags('Authentication')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and issue JWT access + HTTP-only refresh cookie' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.setRefreshCookie(res, result.refreshToken);
    return buildSuccessResponse(
      {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        user: result.user,
      },
      'Authenticated successfully',
    );
  }

  @Public()
  @Post('trainee/signup')
  @HttpCode(HttpStatus.FORBIDDEN)
  @ApiOperation({
    summary: 'Disabled: trainee accounts can only be created by Admin or Super Admin',
  })
  async traineeSignup(
    @Body() dto: TraineeSignupDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.signupTrainee(dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.setRefreshCookie(res, result.refreshToken);
    return buildSuccessResponse(
      {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        user: result.user,
      },
      'Trainee profile created successfully',
    );
  }

  @Public()
  @Post('trainee/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate a trainee profile account' })
  async traineeLogin(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginTrainee(dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.setRefreshCookie(res, result.refreshToken);
    return buildSuccessResponse(
      {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        user: result.user,
      },
      'Trainee authenticated successfully',
    );
  }

  @Get('trainee/profile')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Fetch full profile details for the authenticated trainee' })
  async getTraineeProfile(@CurrentUser('userId') userId: string) {
    const profile = await this.authService.getTraineeProfile(userId);
    return buildSuccessResponse(profile, 'Trainee profile fetched successfully');
  }

  @Patch('trainee/profile')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update profile details for the authenticated trainee' })
  async updateTraineeProfile(
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateTraineeProfileDto,
  ) {
    const profile = await this.authService.updateTraineeProfile(userId, dto);
    return buildSuccessResponse(profile, 'Trainee profile updated successfully');
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh JWT access token' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = (req.cookies as Record<string, string | undefined> | undefined)?.[
      REFRESH_COOKIE_NAME
    ];
    const token = dto.refreshToken ?? cookieToken ?? '';
    const result = await this.authService.refresh(token, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.setRefreshCookie(res, result.refreshToken);
    return buildSuccessResponse(
      {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        user: result.user,
      },
      'Token refreshed successfully',
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Revoke refresh token and clear session cookie' })
  async logout(
    @Body() dto: RefreshTokenDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = (req.cookies as Record<string, string | undefined> | undefined)?.[
      REFRESH_COOKIE_NAME
    ];
    await this.authService.logout(dto.refreshToken ?? cookieToken, user.userId);
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie(REFRESH_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
    });
    return buildSuccessResponse(null, 'Logged out successfully');
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initiate password reset flow' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto);
    return buildSuccessResponse(
      null,
      'If an account exists for that email, reset instructions have been sent.',
    );
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete password reset using token' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto);
    return buildSuccessResponse(null, 'Password has been reset successfully');
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Change password for authenticated user' })
  async changePassword(@CurrentUser('userId') userId: string, @Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(userId, dto);
    return buildSuccessResponse(null, 'Password changed successfully');
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get authenticated user profile and resolved permissions' })
  async me(@CurrentUser('userId') userId: string) {
    const profile = await this.authService.getProfile(userId);
    return buildSuccessResponse(profile, 'Profile fetched successfully');
  }

  private setRefreshCookie(res: Response, token: string): void {
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
