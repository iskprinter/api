
import crypto from 'crypto';

import requester from '#src/tools/Requester.js';
import { Collection } from "#src/databases/index.js";
import log from "#src/tools/log.js";
import {
  Character,
  CharacterLocation,
  Constellation,
  EsiRequest,
  MarketGroup,
  Order,
  Region,
  Skill,
  Station,
  Structure,
  System,
  Transaction,
  Type,
} from '#src/models/index.js';
import {
  AxiosError,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import {
  ServiceUnavailableError,
  TooManyRequestsError,
} from '#src/errors/index.js';

export default class EsiService {

  waitingQueue: Array<() => void> = [];
  activeRequestCount = 0;
  maxRequestCount = 64; // Same as the axios agent max sockets in src/tools/Requester

  constructor(
    public esiRequestCollection: Collection<EsiRequest>
  ) { }

  async getCharacter(characterId: number): Promise<Character> {
    const characterData = await this._request<Character>({
      method: 'get',
      url: `/v5/characters/${characterId}`,
    });
    return {
      ...characterData,
      character_id: characterId,
    }
  }

  async getCharacterLocation(eveAccessToken: string, characterId: number): Promise<CharacterLocation> {
    return this._request<CharacterLocation>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v2/characters/${characterId}/location`,
    });
  }


  async getCharactersActiveOrders(eveAccessToken: string, characterId: number): Promise<Order[]> {
    return this._request<Order[]>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v2/characters/${characterId}/orders`,
    });
  }

  async getCharactersHistoricalOrders(eveAccessToken: string, characterId: number): Promise<Order[]> {
    return this._request<Order[]>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v1/characters/${characterId}/orders/history`,
    });
  }

  async getCharactersSkills(eveAccessToken: string, characterId: number): Promise<{ skills: Skill[], total_sp: number, unallocated_sp: number }> {
    return this._request<{ skills: Skill[], total_sp: number, unallocated_sp: number }>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v4/characters/${characterId}/skills`,
    });
  }

  async getCharactersWallet(eveAccessToken: string, characterId: number): Promise<number> {
    return this._request<number>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v1/characters/${characterId}/wallet`,
    });
  }

  async getCharactersWalletTransactions(eveAccessToken: string, characterId: number): Promise<Transaction[]> {
    return this._request<Transaction[]>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v1/characters/${characterId}/wallet/transactions`,
    });
  }

  async getConstellation(constellationId: number): Promise<Constellation> {
    return this._request<Constellation>({
      method: 'get',
      url: `/v1/universe/constellations/${constellationId}`
    });
  }

  async getConstellations({ regionId }: { regionId?: number } = {}): Promise<Constellation[]> {
    const constellationIds = await (async () => {
      if (regionId) {
        const region = await this.getRegion(regionId);
        return region.constellations;
      }
      return await this._request<number[]>({
        method: 'get',
        url: '/v1/universe/constellations'
      });
    })();
    const constellations = await Promise.all(constellationIds.map((constellationId) => this.getConstellation(constellationId)));
    return constellations;
  }

  async getMarketGroup(marketGroupId: number): Promise<MarketGroup> {
    return this._request<MarketGroup>({
      method: 'get',
      url: `/v1/markets/groups/${marketGroupId}`
    });
  }

  async getMarketGroups(): Promise<MarketGroup[]> {
    const marketGroupIds = await this._request<number[]>({
      method: 'get',
      url: '/v1/markets/groups'
    });
    const marketGroups = await Promise.all(marketGroupIds.map((marketGroupId) => this.getMarketGroup(marketGroupId)));
    return marketGroups;
  }

  async getMarketOrders(regionId: number): Promise<Order[]> {
    return this._request<Order[]>({
      method: 'get',
      url: `/v1/markets/${regionId}/orders/`
    });
  }

  async getMarketTypes(): Promise<Type[]> {
    const marketGroups = await this.getMarketGroups();
    const marketTypeIds = marketGroups.reduce((marketTypeIds: number[], marketGroup) => [...marketTypeIds, ...marketGroup.types], []);
    const marketTypes = await Promise.all(marketTypeIds.map((marketTypeId) => this.getType(marketTypeId)));
    return marketTypes;
  }

  async getRegion(regionId: number): Promise<Region> {
    return this._request<Region>({
      method: 'get',
      url: `/v1/universe/regions/${regionId}`
    });
  }

  async getRegions(): Promise<Region[]> {
    const regionIds = await this._request<number[]>({
      method: 'get',
      url: '/v1/universe/regions'
    });
    const regions = await Promise.all(regionIds.map((regionId) => this.getRegion(regionId)));
    return regions;
  }

  async getStation(stationId: number): Promise<Station> {
    return this._request<Station>({
      method: 'get',
      url: `/v2/universe/stations/${stationId}`
    });
  }

  async getStations({ systemId }: { systemId: number }): Promise<Station[]> {
    const system = await this._request<System>({
      method: 'get',
      url: `/v4/universe/systems/${systemId}`
    });
    const stationIds = system.stations;
    if (!stationIds) {
      return [];
    }
    const stations = await Promise.all(stationIds.map((stationId) => this.getStation(stationId)));
    return stations;
  }

  async getStructure(eveAccessToken: string, structureId: number): Promise<Structure> {
    const structure = await this._request<Structure>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v2/universe/structures/${structureId}`,
    });
    return {
      ...structure,
      structure_id: structureId,
    }
  }

  async getStructureOrders(eveAccessToken: string, structureId: number): Promise<Order[]> {
    return this._request<Order[]>({
      headers: {
        authorization: `Bearer ${eveAccessToken}`,
      },
      method: 'get',
      url: `/v1/markets/structures/${structureId}`,
    });
  }

  async getStructures(eveAccessToken: string, { systemId }: { systemId: number }): Promise<Structure[]> {
    const structureIds = await this._request<number[]>({
      method: 'get',
      url: '/v1/universe/structures'
    });
    const structures = await Promise.all(structureIds.map(async (structureId) => {
      const structure = await this.getStructure(eveAccessToken, structureId);
      return {
        ...structure,
        structure_id: structureId,
      }
    }));
    return structures.filter((structure) => structure.solar_system_id === systemId);
  }

  async getSystems({ regionId }: { regionId: number }): Promise<System[]> {
    const region = await this._request<Region>({
      method: 'get',
      url: `/v1/universe/regions/${regionId}`
    });
    const constellationIds = region.constellations;
    const constellations = await Promise.all(constellationIds.map((constellationId) => {
      return this._request<Constellation>({
        method: 'get',
        url: `/v1/universe/constellations/${constellationId}`
      });
    }));
    const systemIds = constellations.reduce((systemIds: number[], constellation) => [...systemIds, ...(constellation.systems || [])], []);
    const systems = await Promise.all(systemIds.map(async (systemId) => {
      return this._request<System>({
        method: 'get',
        url: `/v4/universe/systems/${systemId}`
      });
    }));
    return systems;
  }

  async getType(typeId: number): Promise<Type> {
    const type = await this._request<Type>({
      method: 'get',
      url: `/v3/universe/types/${typeId}`,
    });
    return type;
  }

  async enqueueRequest<T>(request: () => Promise<T>): Promise<T> {
    if (this.activeRequestCount >= this.maxRequestCount) {
      await new Promise<void>((resolve) => {
        this.waitingQueue.push(resolve);
      });
    } else {
      this.activeRequestCount += 1;
    }

    try {
      return await request();
    } finally {
      const next = this.waitingQueue.shift();
      if (next) {
        // Pass this slot straight to the next waiter without decrementing
        next();
      } else {
        this.activeRequestCount -= 1;
      }
    }
  }

  async _request<T>(config: AxiosRequestConfig): Promise<T> {

    const firstPageResponse = await this.enqueueRequest(() => this._getPage<T>(config));
    const totalPages = firstPageResponse.headers['x-pages'] ? Number(firstPageResponse.headers['x-pages']) : 1;
    if (totalPages === 1) {
      return firstPageResponse.data;
    }
    const requests = [];
    for (let page = 2; page <= totalPages; page += 1) {
      requests.push(async () => {
        return this._getPage<T>(config, page);
      });
    }
    const responses = await Promise.all(requests.map(async (request) => this.enqueueRequest(request)));

    const responseData = [firstPageResponse, ...responses]
      .map((response) => response.data as unknown[])
      .reduce((d1, d2) => [...d1, ...d2], []);
    return responseData as T;
  }

  async _getPage<T>(config: AxiosRequestConfig, page?: number): Promise<AxiosResponse<T>> {
    const configForUniqueRequestId = {
      ...config, // Includes method and url
      baseURL: `https://esi.evetech.net`,
      headers: {
        ...config?.headers,
      },
      params: {
        ...config?.params,
        ...(page ? { page } : {}),
      }
    };

    // Retrieve the cached request from the database
    const requestId = this._getRequestId(configForUniqueRequestId);
    const priorRequest = await this._getRequest(requestId);
    const completeConfig = {
      ...configForUniqueRequestId,
      headers: {
        ...configForUniqueRequestId.headers,
        ...(priorRequest?.etag && { 'if-none-match': priorRequest.etag }),
        'user-agent': 'agent=axios; contact=Kronn8',
      }
    };

    if (!this._requestDataHasExpired(priorRequest)) {
      log.debug(`Data for requestId ${requestId} has not expired yet.`);
      return priorRequest.response as AxiosResponse<T>;
    }

    await this._withExponentialBackoff(
      () => {
        if (!this._requestIsLocked(priorRequest)) {
          return;
        }
        throw new TooManyRequestsError();
      },
      (err) => {
        if (err instanceof TooManyRequestsError) {
          // Do nothing
        }
        throw err;
      },
      () => { throw new TooManyRequestsError(); }
    )

    const response = await this._withRequestLocked(requestId, async () => {
      try {
        const response = await this._retryOnServerError(() => {
          return requester.request<T>(completeConfig);
        });
        await this._updatePriorRequest(requestId, {
          expires: new Date(String(response.headers.expires)).getTime(),
          response: {
            data: response.data,
            headers: response.headers,
            status: response.status,
            statusText: response.statusText,
          }
        });
        return response;
      } catch (err) {
        if (err instanceof AxiosError) {
          switch (err.response?.status) {
            case 304:
              log.info(`Data for request with requestId ${requestId} is unchanged.`);
              await this._updatePriorRequest(requestId, {
                expires: new Date(String(err.response?.headers.expires)).getTime()
              });
              break;
            default:
              throw err;
          }
        }
        throw err;
      }
    });
    return response;
  }

  async _getRequest(requestId: string): Promise<EsiRequest> {
    const esiRequestData = await this.esiRequestCollection.findOne({ requestId });
    return esiRequestData;
  }


  _getRequestId(config: AxiosRequestConfig): string {
    const requestId = crypto.createHash('md5')
      .update(JSON.stringify(config))
      .digest('hex');
    return requestId;
  }

  async _lockRequest(requestId: string): Promise<EsiRequest> {
    return this.esiRequestCollection.updateOne(
      { requestId },
      { locked: Date.now() }
    );
  }

  _requestDataHasExpired(request: EsiRequest) {
    return !request || !request.expires || request.expires < Date.now();
  }

  _requestIsLocked(request: EsiRequest) {
    return request && request.locked > (Date.now() - 1000 * 60);
  }

  async _retryOnServerError<T>(request: () => Promise<AxiosResponse<T>>): Promise<AxiosResponse<T>> {
    return this._withExponentialBackoff(
      async () => await request(),
      (err: unknown) => {
        if (!(err instanceof AxiosError)) {
          throw err;
        }
        if (!err.response) {
          throw err;
        }
        if (![502, 503, 504].includes(err.response.status)) {
          throw err;
        }
      },
      () => { throw new ServiceUnavailableError('ESI appears to be down.'); }
    );
  }

  async _updatePriorRequest(requestId: string, request: Partial<EsiRequest>): Promise<EsiRequest> {
    return this.esiRequestCollection.updateOne(
      { requestId },
      request
    );
  }

  async _unlockRequest(requestId: string): Promise<EsiRequest> {
    return this.esiRequestCollection.updateOne(
      { requestId },
      { locked: 0 }
    );
  }

  async _withExponentialBackoff<T>(
    request: () => T | Promise<T>,
    onError: (err: unknown) => unknown | Promise<unknown>,
    otherwise: () => Promise<T>,
    { maxAttempts = 3, initialDelay = 50 /* ms */, expBackoff = 2 } = {},
  ): Promise<T> {
    const delay = (attempt: number): number => {
      return Math.random() * initialDelay * (expBackoff ** attempt) / 2
    };
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        return await request();
      } catch (err) {
        await onError(err);
        await new Promise((resolve) => setTimeout(resolve, delay(attempt)));
      }
    }
    return await otherwise();
  }

  async _withRequestLocked<T>(requestId: string, next: () => Promise<T>): Promise<T> {
    // Lock the EsiRequest document.
    log.info(`Locking request with requestId '${requestId}'...`);
    await this._lockRequest(requestId);
    try {
      return await next();
    } finally {
      log.info(`Unlocking request with requestId '${requestId}'...`);
      await this._unlockRequest(requestId);
    }
  }

}
