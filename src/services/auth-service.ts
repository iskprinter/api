import fs from 'node:fs/promises';

import { AxiosError } from 'axios';
import * as jose from 'jose';
import env from 'env-var';

import { Collection } from '#src/databases/index.js';
import { Token } from '#src/models/index.js'
import { UnauthorizedError } from '#src/errors/index.js'
import ForbiddenError from '#src/errors/ForbiddenError.js';
import log from '#src/tools/log.js';
import requester from '#src/tools/Requester.js';

const JWT_ALG = 'ML-DSA-65';

export default class AuthService {

  constructor(
    public tokensCollection: Collection<Token>
  ) { }

  basicAuthHeader(): string {
    const clientId = env.get('CLIENT_ID').required().asString();
    const clientSecret = env.get('CLIENT_SECRET').required().asString();
    const basicAuth = `${clientId}:${clientSecret}`;
    const encodedBasicAuth = Buffer.from(basicAuth).toString('base64');
    const basicAuthHeader = `Basic ${encodedBasicAuth}`;
    return basicAuthHeader;
  }

  async createTokenFromAuthorizationCode(code: string): Promise<Token> {
    const config = {
      headers: {
        'Authorization': this.basicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
        'Host': 'login.eveonline.com',
        'User-Agent': 'agent=axios; contact=Kronn8',
      }
    };
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code
    });
    const eveResponse = await (async () => {
      try {
        return await requester.post('https://login.eveonline.com/v2/oauth/token', body.toString(), config);
      } catch (err) {
        if (err instanceof AxiosError) {
          if (err.response?.status === 401) {
            throw new UnauthorizedError()
          }
        }
        throw err;
      }
    })()
    const {
      access_token: eveAccessToken,
      refresh_token: eveRefreshToken
    } = eveResponse.data;
    const payload = this.decodeJwtPayload(eveAccessToken);
    const characterId = payload.sub.match(/CHARACTER:EVE:(?<characterId>\d+)/).groups.characterId;

    const iskprinterTokenPayload = {
      characterId,
      characterName: payload.name
    };
    const iskprinterAccessToken = await this.createJwt(iskprinterTokenPayload, '20m');
    const iskprinterRefreshToken = await this.createJwt(iskprinterTokenPayload, '20d');
    const token: Token = {
      iskprinterAccessToken,
      iskprinterRefreshToken,
      eveAccessToken,
      eveRefreshToken,
    };
    await this.tokensCollection.insertOne(token)
    return token;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  decodeJwtPayload(jwt: string): any {
    return JSON.parse(Buffer.from(
      jwt
        .split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/'),
      'base64'
    ).toString());
  }

  async deleteTokens(tokens: Partial<Token>): Promise<void> {
    await this.tokensCollection.delete(tokens);
  }

  async refreshEveTokens(eveRefreshToken: string): Promise<Token> {
    // Send it to Eve for refreshing.
    const config = {
      headers: {
        'Authorization': this.basicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
        'Host': 'login.eveonline.com',
        'User-Agent': 'agent=axios; contact=Kronn8',
      }
    }
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: eveRefreshToken
    });
    const eveResponse = await (async () => {
      try {
        return await requester.post('https://login.eveonline.com/v2/oauth/token', body.toString(), config)
         
      } catch (err) {
        if (err instanceof AxiosError) {
          if (err.response?.status === 400 && err.response.data.error === 'invalid_grant') {
            log.error(err.toJSON());
            throw new ForbiddenError('The Eve API rejected the refresh token.')
          }
        }
        throw err;
      }
    })();
    const {
      access_token: newEveAccessToken,
      refresh_token: newEveRefreshToken
    } = eveResponse.data;
    return await this.tokensCollection.updateOne({ eveRefreshToken }, {
      eveAccessToken: newEveAccessToken,
      eveRefreshToken: newEveRefreshToken
    });
  }

  async refreshIskprinterTokens(iskprinterRefreshToken: string): Promise<Token> {
    const iskprinterTokenPayload = this.decodeJwtPayload(iskprinterRefreshToken);
    const priorToken = await this.tokensCollection.findOne({ iskprinterRefreshToken });
    if (!priorToken) {
      throw new ForbiddenError(`No such refresh token was found.`);
    }
    const newIskprinterAccessToken = await this.createJwt(iskprinterTokenPayload, '20m');
    const newIskprinterRefreshToken = await this.createJwt(iskprinterTokenPayload, '20d');
    const newToken: Token = {
      ...priorToken,
      iskprinterAccessToken: newIskprinterAccessToken,
      iskprinterRefreshToken: newIskprinterRefreshToken,
    };
    await this.tokensCollection.updateOne({ eveRefreshToken: newToken.eveRefreshToken }, newToken);
    return newToken;
  }

  async createJwt(payload: jose.JWTPayload, expiration: string): Promise<string> {
    const jwtPrivateKeyPath = env.get('JWT_PRIVATE_KEY_PATH').required().asString();
    const jwtPrivateKeyContent = await fs.readFile(jwtPrivateKeyPath, 'utf8');
    const jwtPrivateKey = await jose.importPKCS8(jwtPrivateKeyContent.trim(), JWT_ALG);
    return new jose.SignJWT(payload)
      .setExpirationTime(expiration)
      .setIssuedAt()
      .setProtectedHeader({ alg: JWT_ALG })
      .sign(jwtPrivateKey);
  }

  createRefreshToken(payload: jose.JWTPayload): jose.ProduceJWT {
    return new jose.SignJWT(payload).setExpirationTime('20d');
  }

  getCharacterIdFromAuthHeader(authHeader?: string): number {
    const iskprinterAccessToken = this.getTokenFromAuthorizationHeader(authHeader);
    const payload = this.decodeJwtPayload(iskprinterAccessToken);
    const characterId = Number(payload.characterId);
    return characterId;
  }

  async getTokens(partialToken: Partial<jose.JWTPayload>): Promise<Token> {
    return await this.tokensCollection.findOne(partialToken);
  }

  getTokenFromAuthorizationHeader(authorization?: string): string {
    if (!authorization) {
      throw new UnauthorizedError('Authorization header is not present.');
    }
    const regexMatches = authorization.match(/^Bearer (?<token>.*)$/);
    if (!regexMatches) {
      throw new UnauthorizedError(`Authorization header does not match regex '/^Bearer (.*)$/'`);
    }
    const regexGroupsCaptured = regexMatches.groups;
    if (!regexGroupsCaptured) {
      throw new UnauthorizedError(`Authorization header does not match regex '/^Bearer (.*)$/'`);
    }
    const token = regexGroupsCaptured.token;
    return token;
  }

  tokenIsExpired(token: string, bufferMs?: number): boolean {
    const payload = this.decodeJwtPayload(token);
    if (!payload.exp || (payload.exp < Math.floor((Date.now() + (bufferMs || 0)) / 1000))) {
      return true;
    }
    return false;
  }

   
  async verifyIskprinterJwt(iskprinterToken: string): Promise<jose.JWTPayload> {
    if (this.tokenIsExpired(iskprinterToken)) {
      throw new ForbiddenError('The JWT has expired.');
    }
    const jwtPublicKeyPath = env.get('JWT_PUBLIC_KEY_PATH').required().asString();
    const jwtPublicKeyContent = await fs.readFile(jwtPublicKeyPath, 'utf8');
    const jwtPublicKey = await jose.importSPKI(jwtPublicKeyContent.trim(), JWT_ALG);

    let payload;
    try {
      ({ payload } = await jose.jwtVerify(iskprinterToken, jwtPublicKey, {
        algorithms: [JWT_ALG],
      }));
    } catch (err) {
      log.warn(err);
      throw new ForbiddenError(`JWT verification did not pass.`);
    }
    return payload;
  }

  async withEveReauth<T>(authHeader: string, request: (eveAccessToken: string) => Promise<T>): Promise<T> {
    const iskprinterAccessToken = this.getTokenFromAuthorizationHeader(authHeader);
    // This will throw with an HTTP response if verification fails.
    await this.verifyIskprinterJwt(iskprinterAccessToken);
    let tokens = await this.getTokens({ iskprinterAccessToken });
    const bufferMs = 1000 * 60 * 1; // 1 minute
    if (this.tokenIsExpired(tokens.eveAccessToken, bufferMs)) {
      tokens = await this.refreshEveTokens(tokens.eveRefreshToken);
    }
    try {
      return await request(tokens.eveAccessToken);
    } catch (err) {
      if (err instanceof AxiosError) {
        if (!err.response) {
          throw err;
        }
        if (err.response.status === 403) {
          throw new ForbiddenError();
        }
      }
      throw err;
    }
  }

  async validateAuth(authHeader?: string) {
    if (!authHeader) {
      throw new UnauthorizedError('No authorization header is present');
    }
    const authHeaderRegex = /^Bearer [\w-]+.[\w-]+.[\w-]+$/;
    if (!authHeader.match(authHeaderRegex)) {
      throw new UnauthorizedError(`Auth header does not match pattern ${authHeaderRegex}.`);
    }
    const token = (authHeader.match(/^Bearer (?<token>[\w-]+.[\w-]+.[\w-]+)$/) as RegExpMatchArray)[1];
    return this.verifyIskprinterJwt(token);
  }
}
