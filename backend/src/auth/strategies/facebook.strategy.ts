import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-facebook';
import { ConfigService } from '@nestjs/config';
import { OAuthProfile } from './google.strategy';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(config: ConfigService) {
    super({
      clientID: config.get<string>('FACEBOOK_CLIENT_ID', ''),
      clientSecret: config.get<string>('FACEBOOK_CLIENT_SECRET', ''),
      callbackURL: config.get<string>('FACEBOOK_CALLBACK_URL', 'http://localhost:3000/api/auth/facebook/callback'),
      profileFields: ['id', 'displayName', 'emails', 'photos'],
      scope: ['email'],
    });
  }

  async validate(_accessToken: string, _refreshToken: string, profile: Profile, done: (err: any, user: any) => void) {
    const email = profile.emails?.[0]?.value;
    const name = profile.displayName;
    const avatarUrl = profile.photos?.[0]?.value;

    if (!email) {
      return done(new Error('No email from Facebook (user may have hidden their email)'), false);
    }

    const oauthUser: OAuthProfile = {
      provider: 'FACEBOOK',
      providerId: profile.id,
      email,
      name: name || email.split('@')[0],
      avatarUrl,
    };
    done(null, oauthUser);
  }
}
