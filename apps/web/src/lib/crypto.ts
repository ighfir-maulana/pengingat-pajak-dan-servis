import "server-only";

// Enkripsi hanya boleh dipakai di server. Impor dari komponen klien akan
// menggagalkan build (lihat ARCHITECTURE.md bagian 14, keputusan X-17).
export * from "@garage/shared/crypto";
