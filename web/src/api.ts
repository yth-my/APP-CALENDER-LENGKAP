// Versi APK offline: tidak ada server dan tidak ada arsip spreadsheet.
// findArchive selalu kosong sehingga hasil selalu dihitung langsung di
// perangkat; saveCalculation tidak menyimpan apa pun. Hasil generate
// hanya tampil di layar, tidak diklaim tersimpan di mana pun.

export interface ArchiveEntry {
  id: number;
  kind: "primbon" | "hanacaraka" | "jodoh";
  inputKey: string;
  inputLabel: string;
  inputDetail: string;
  resultTitle: string;
  resultText: string;
  resultJson: string;
  sheetSynced: boolean;
  createdAt: string;
}

interface SaveArgs {
  kind: "primbon" | "hanacaraka" | "jodoh";
  inputKey: string;
  inputLabel: string;
  inputDetail: string;
  resultTitle: string;
  resultText: string;
  resultJson: string;
}

export const api = {
  async findArchive(_args: { kind: string; inputKey: string }): Promise<{ entry: ArchiveEntry | null }> {
    return { entry: null };
  },
  async saveCalculation(_args: SaveArgs): Promise<{ entry: ArchiveEntry | null }> {
    return { entry: null };
  },
  async listArchive(): Promise<{ entries: ArchiveEntry[] }> {
    return { entries: [] };
  },
};

// Pengganti tipe ApiResponse dari SDK ruang, cukup untuk pemakaian di App.tsx.
export type ApiResponse<T, K extends keyof T> = T[K] extends (...args: never[]) => Promise<infer R> ? R : never;
