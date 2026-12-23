import type { AxiosResponse, RawAxiosRequestConfig } from 'axios';
import type * as sdk from 'sailpoint-api-client';

/**
 * Types for SailPointSDKService.
 *
 * All method signatures come from the installed sailpoint-api-client package.
 * Nothing is generated: when you update the SDK, new methods and changed
 * request and response types are available at once.
 *
 * Rules (the same rules as the main-process registry in app/sailpoint-sdk/sailpoint-sdk.ts):
 * - Identity Security methods keep their SDK names, for example `listSourcesV1`.
 * - NERM methods get a `Nerm` suffix (`...NERMApi` classes) or a `NermV2025`
 *   suffix (`...NERMV2025Api` classes).
 * - Generic methods (`genericGet`, `genericPost`, ...) come from `DefaultApi`.
 * - Each method takes the SDK request parameters object (if the SDK method has
 *   one) and returns `Promise<AxiosResponse<T>>`. The SDK `axiosOptions`
 *   argument is not available, because the call runs in the main process.
 */

type SdkExports = typeof sdk;
type ApiClass = abstract new (...args: any) => object;

/** True if P is the SDK `axiosOptions` argument, that is, the method has no request parameters. */
type IsAxiosOptions<P> = [NonNullable<P>] extends [RawAxiosRequestConfig]
  ? [RawAxiosRequestConfig] extends [NonNullable<P>]
    ? true
    : false
  : false;

type IsExactly<A, B> = (<G>() => G extends A ? 1 : 2) extends (<G>() => G extends B ? 1 : 2) ? true : false;

/**
 * Response data type. The SDK uses `object` for untyped responses (for example
 * search results). `object` has no properties, so this type uses `any` instead.
 */
type ResponseData<T> = IsExactly<T, object> extends true
  ? any
  : T extends Array<infer E>
    ? IsExactly<E, object> extends true
      ? Array<any>
      : T
    : T;

/** Converts one SDK method signature to the SailPointSDKService signature. */
export type SdkMethod<F> = F extends (...args: infer A) => Promise<AxiosResponse<infer T, any>>
  ? A extends []
    ? () => Promise<AxiosResponse<ResponseData<T>, any>>
    : IsAxiosOptions<A[0]> extends true
      ? () => Promise<AxiosResponse<ResponseData<T>, any>>
      : undefined extends A[0]
        ? (requestParameters?: NonNullable<A[0]>) => Promise<AxiosResponse<ResponseData<T>, any>>
        : (requestParameters: A[0]) => Promise<AxiosResponse<ResponseData<T>, any>>
  : never;

/**
 * The SDK methods of one API class. The public members of an SDK API class are
 * all methods. A plain mapped type keeps the SDK JSDoc, so the editor shows the
 * description of each method.
 */
export type SdkApiMethods<C extends ApiClass> = {
  [K in keyof InstanceType<C>]: SdkMethod<InstanceType<C>[K]>;
};

/** The SDK methods of one API class, with a suffix on each method name (used for NERM). */
export type SdkApiMethodsWithSuffix<C extends ApiClass, Suffix extends string> = {
  [K in keyof InstanceType<C> as `${K & string}${Suffix}`]: SdkMethod<InstanceType<C>[K]>;
};

type UnionToIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (arg: infer I) => void ? I : never;

type IdnApiClasses = SdkExports['SailPoint'];

type IdnMethods = UnionToIntersection<
  { [K in keyof IdnApiClasses]: IdnApiClasses[K] extends ApiClass ? SdkApiMethods<IdnApiClasses[K]> : never }[keyof IdnApiClasses]
>;

type NermMethods = UnionToIntersection<
  {
    [K in keyof SdkExports]: K extends `${string}NERMV2025Api`
      ? never
      : K extends `${string}NERMApi`
        ? SdkExports[K] extends ApiClass
          ? SdkApiMethodsWithSuffix<SdkExports[K], 'Nerm'>
          : never
        : never;
  }[keyof SdkExports]
>;

type NermV2025Methods = UnionToIntersection<
  {
    [K in keyof SdkExports]: K extends `${string}NERMV2025Api`
      ? SdkExports[K] extends ApiClass
        ? SdkApiMethodsWithSuffix<SdkExports[K], 'NermV2025'>
        : never
      : never;
  }[keyof SdkExports]
>;

type GenericMethods = SdkApiMethods<SdkExports['DefaultApi']>;

/** All methods of SailPointSDKService. */
export type SailPointSdkMethods = IdnMethods & NermMethods & NermV2025Methods & GenericMethods;

/** The name of a SailPointSDKService method, for example `'listSourcesV1'`. */
export type SailPointSdkMethodName = Extract<keyof SailPointSdkMethods, string>;

/** The request parameters type of a SailPointSDKService method. */
export type SdkRequest<M extends SailPointSdkMethodName> = Parameters<SailPointSdkMethods[M]>[0];

/** The response data type of a SailPointSDKService method. */
export type SdkResponseData<M extends SailPointSdkMethodName> = Awaited<ReturnType<SailPointSdkMethods[M]>>['data'];
