/* eslint-disable @typescript-eslint/no-explicit-any */
declare module 'multer' {
  export interface DiskStorageOptions {
    destination?:
      | string
      | ((
          req: any,
          file: Express.Multer.File,
          cb: (error: Error | null, destination: string) => void,
        ) => void);
    filename?: (
      req: any,
      file: Express.Multer.File,
      cb: (error: Error | null, filename: string) => void,
    ) => void;
  }

  export interface StorageEngine {
    _handleFile(req: any, file: Express.Multer.File, cb: (error?: any, info?: any) => void): void;
    _removeFile(req: any, file: Express.Multer.File, cb: (error: Error | null) => void): void;
  }

  export function diskStorage(options: DiskStorageOptions): StorageEngine;

  const multer: any;
  export default multer;
}

declare namespace Express {
  namespace Multer {
    export interface File {
      fieldname: string;
      originalname: string;
      encoding: string;
      mimetype: string;
      size: number;
      destination: string;
      filename: string;
      path: string;
      buffer: Buffer;
    }
  }
}
