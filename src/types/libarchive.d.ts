declare module 'libarchive.js' {
  export interface ArchiveCompressedFile {
    name: string;
    size: number;
    lastModified?: number;
    extract(): Promise<File>;
  }

  export interface ArchiveFileEntry {
    file: ArchiveCompressedFile | string;
    path: string;
  }

  export interface ArchiveInstance {
    hasEncryptedData(): Promise<boolean | null>;
    getFilesArray(): Promise<ArchiveFileEntry[]>;
    extractSingleFile(path: string): Promise<File>;
    close(): Promise<void>;
  }

  export interface ArchiveInitOptions {
    workerUrl?: string;
  }

  export class Archive {
    static init(options?: ArchiveInitOptions): ArchiveInitOptions;
    static open(file: File): Promise<ArchiveInstance>;
  }
}
