import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Authenticates the request when a valid Bearer token is present, but allows
 * anonymous access when no token is provided or the token is invalid.
 * `request.user` is populated for authenticated callers and stays undefined
 * for anonymous ones.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(...args: any[]): any {
    return args[1] || null;
  }
}
