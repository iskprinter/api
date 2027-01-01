import { AxiosResponse } from "axios";

export default interface EsiRequest {
  etag: string;
  expires: number;
  locked: number;
  method: string;
  params: object;
  requestId: string
  response: Partial<AxiosResponse<unknown>>;
  url: string;
}
